import fs from "fs"
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { askAI } from "../services/openRouter.services.js";
import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";
import { normalizeScore } from "../utils/interviewScoring.js";

export const analyzeResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Resume required" });
    }
    if (req.file.mimetype !== "application/pdf" || req.file.size > 5 * 1024 * 1024) {
      return res.status(400).json({ message: "Upload a PDF resume smaller than 5 MB." });
    }

    // Bug fix: Use in-memory buffer (multer uses memoryStorage — no file path exists on Render)
    const uint8Array = new Uint8Array(req.file.buffer)
    const pdf = await pdfjsLib.getDocument({ data: uint8Array }).promise;

    let resumeText = "";

    // Extract text from all pages
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items.map(item => item.str).join(" ");
      resumeText += pageText + "\n";
    }

    resumeText = resumeText.replace(/\s+/g, " ").trim();

    const messages = [
      {
        role: "system",
        content: `Extract structured data from resume. Return strictly JSON:
{
  "role": "string",
  "experience": "string",
  "projects": ["project1", "project2"],
  "skills": ["skill1", "skill2"]
}`
      },
      { role: "user", content: resumeText }
    ];

    const aiResponse = await askAI(messages)
    // Bug fix: Strip markdown code fences before parsing JSON
    const cleanedResponse = aiResponse.replace(/```json/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanedResponse);

    res.json({
      role: parsed.role,
      experience: parsed.experience,
      projects: parsed.projects,
      skills: parsed.skills,
      resumeText
    });

  } catch (error) {
    console.error("analyzeResume error:", error);
    return res.status(500).json({ message: error.message });
  }
};


export const generateQuestion = async (req, res) => {
  try {
    let { role, experience, mode, resumeText, projects, skills } = req.body

    role = role?.trim();
    experience = experience?.trim();
    mode = mode?.trim();

    if (!role || !experience || !mode || !["HR", "Technical"].includes(mode)) {
      return res.status(400).json({ message: "A valid role, experience level and interview mode are required." });
    }
    if (role.length > 100 || experience.length > 100) {
      return res.status(400).json({ message: "Role and experience must be 100 characters or fewer." });
    }

    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    if (user.credits < 50) {
      return res.status(400).json({
        message: "Not enough credits. Minimum 50 required."
      });
    }

    const projectText = Array.isArray(projects) && projects.length
      ? projects.join(", ")
      : "None";

    const skillsText = Array.isArray(skills) && skills.length
      ? skills.join(", ")
      : "None";

    const safeResume = resumeText?.trim() || "None";

    const userPrompt = `
    Role:${role}
    Experience:${experience}
    InterviewMode:${mode}
    Projects:${projectText}
    Skills:${skillsText},
    Resume:${safeResume}
    `;

    if (!userPrompt.trim()) {
      return res.status(400).json({
        message: "Prompt content is empty."
      });
    }

    const messages = [

      {
        role: "system",
        content: `
You are a real human interviewer conducting a professional interview.

Speak in simple, natural English as if you are directly talking to the candidate.

Generate exactly 5 interview questions.

Strict Rules:
- Each question must contain between 15 and 25 words.
- Each question must be a single complete sentence.
- Do NOT number them.
- Do NOT add explanations.
- Do NOT add extra text before or after.
- One question per line only.
- Keep language simple and conversational.
- Questions must feel practical and realistic.

Difficulty progression:
Question 1 → easy  
Question 2 → easy  
Question 3 → medium  
Question 4 → medium  
Question 5 → hard  

Make questions based on the candidate’s role, experience,interviewMode, projects, skills, and resume details.
`
      }
      ,
      {
        role: "user",
        content: userPrompt
      }
    ];


    const aiResponse = await askAI(messages)

    if (!aiResponse || !aiResponse.trim()) {
           
      return res.status(500).json({
        message: "AI returned empty response."
      });

    }

    const questionsArray = aiResponse
      .split("\n")
      .map(q => q.trim().replace(/^\s*(?:[-*]\s*|\d+[.)]\s*)/, ""))
      .filter(q => q.length > 0)
      .slice(0, 5);

    if (questionsArray.length !== 5) {
      
      return res.status(500).json({
        message: "AI failed to generate questions."
      });
    }

    const chargedUser = await User.findOneAndUpdate(
      { _id: user._id, credits: { $gte: 50 } },
      { $inc: { credits: -50 } },
      { new: true }
    );
    if (!chargedUser) {
      return res.status(400).json({ message: "Not enough credits. Minimum 50 required." });
    }

    let interview;
    try {
      interview = await Interview.create({
        userId: user._id,
        role,
        experience,
        mode,
        resumeText: safeResume,
        questions: questionsArray.map((q, index) => ({
          question: q,
          difficulty: ["easy", "easy", "medium", "medium", "hard"][index],
          timeLimit: [60, 60, 90, 90, 120][index],
        }))
      });
    } catch (createError) {
      await User.updateOne({ _id: user._id }, { $inc: { credits: 50 } });
      throw createError;
    }

    return res.json({
      interviewId: interview._id,
      creditsLeft: chargedUser.credits,
      userName: chargedUser.name,
      questions: interview.questions
    });
  } catch (error) {
    return res.status(500).json({message:`failed to create interview ${error}`})
  }
}


export const submitAnswer = async (req, res) => {
  try {
    const { interviewId, questionIndex, answer = "", timeTaken = 0 } = req.body || {};
    if (!interviewId || !Number.isInteger(Number(questionIndex)) || Number(questionIndex) < 0) {
      return res.status(400).json({ message: "A valid interview ID and question index are required." });
    }
    if (typeof answer !== "string" || answer.length > 12000) {
      return res.status(400).json({ message: "Answer must be text under 12,000 characters." });
    }

    const interview = await Interview.findOne({ _id: interviewId, userId: req.userId });
    if (!interview) return res.status(404).json({ message: "Interview not found." });
    if (interview.status === "completed") {
      return res.status(409).json({ message: "This interview is already completed." });
    }

    const index = Number(questionIndex);
    const question = interview.questions[index];
    if (!question) return res.status(404).json({ message: "Question not found." });

    const elapsed = Number(timeTaken);
    if (!Number.isFinite(elapsed) || elapsed < 0) {
      return res.status(400).json({ message: "Invalid answer duration." });
    }

    if (!answer.trim()) {
      question.score = 0;
      question.confidence = 0;
      question.communication = 0;
      question.correctness = 0;
      question.feedback = "No answer was submitted. Try to provide a clear, relevant response.";
      question.answer = "";
      await interview.save();
      return res.json({ feedback: question.feedback });
    }

    if (elapsed > question.timeLimit + 3) {
      question.score = 0;
      question.confidence = 0;
      question.communication = 0;
      question.correctness = 0;
      question.feedback = "The time limit was exceeded. Practice giving a concise response.";
      question.answer = answer.trim();
      await interview.save();
      return res.json({ feedback: question.feedback });
    }

    const messages = [
      {
        role: "system",
        content: `Evaluate the candidate's answer fairly as a professional interviewer.
Score confidence, communication, and correctness separately from 0 to 10.
finalScore must be the arithmetic mean of those three scores, rounded to one decimal.
Feedback must be 10 to 25 words, specific and constructive.
Return ONLY valid JSON: {"confidence":0,"communication":0,"correctness":0,"finalScore":0,"feedback":"..."}.`,
      },
      { role: "user", content: `Question: ${question.question}\nAnswer: ${answer.trim()}` },
    ];

    const aiResponse = await askAI(messages);
    const cleanedResponse = aiResponse.replace(/```json/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanedResponse);
    const confidence = normalizeScore(parsed.confidence);
    const communication = normalizeScore(parsed.communication);
    const correctness = normalizeScore(parsed.correctness);
    const finalScore = Number(((confidence + communication + correctness) / 3).toFixed(1));
    const feedback = typeof parsed.feedback === "string" ? parsed.feedback.trim().slice(0, 500) : "";
    if (!feedback) throw new Error("AI returned missing feedback.");

    question.answer = answer.trim();
    question.confidence = confidence;
    question.communication = communication;
    question.correctness = correctness;
    question.score = finalScore;
    question.feedback = feedback;
    await interview.save();

    return res.status(200).json({ feedback, score: finalScore });
  } catch (error) {
    console.error("submitAnswer failed:", error.message);
    return res.status(502).json({ message: "Unable to evaluate this answer. Please retry." });
  }
};

export const finishInterview = async (req,res) => {
  try {
    const { interviewId } = req.body || {};
    if (!interviewId) {
      return res.status(400).json({ message: "Interview ID is required." });
    }
    const interview = await Interview.findOne({ _id: interviewId, userId: req.userId })
    if (!interview) {
      return res.status(404).json({ message: "Interview not found." });
    }
    if (interview.status === "completed") {
      return res.status(409).json({ message: "This interview is already completed." });
    }
    if (!interview.questions.length || interview.questions.some((question) => !question.feedback)) {
      return res.status(409).json({ message: "Submit or time out every question before finishing the interview." });
    }

    const totalQuestions = interview.questions.length;

    let totalScore = 0;
    let totalConfidence = 0;
    let totalCommunication = 0;
    let totalCorrectness = 0;

    interview.questions.forEach((q) => {
      totalScore += q.score || 0;
      totalConfidence += q.confidence || 0;
      totalCommunication += q.communication || 0;
      totalCorrectness += q.correctness || 0;
    });

    const finalScore = totalQuestions
      ? totalScore / totalQuestions
      : 0;

    const avgConfidence = totalQuestions
      ? totalConfidence / totalQuestions
      : 0;

    const avgCommunication = totalQuestions
      ? totalCommunication / totalQuestions
      : 0;

    const avgCorrectness = totalQuestions
      ? totalCorrectness / totalQuestions
      : 0;

    interview.finalScore = finalScore;
    interview.status = "completed";

    await interview.save();

    return res.status(200).json({
       finalScore: Number(finalScore.toFixed(1)),
      confidence: Number(avgConfidence.toFixed(1)),
      communication: Number(avgCommunication.toFixed(1)),
      correctness: Number(avgCorrectness.toFixed(1)),
      questionWiseScore: interview.questions.map((q) => ({
        question: q.question,
        score: q.score || 0,
        feedback: q.feedback || "",
        confidence: q.confidence || 0,
        communication: q.communication || 0,
        correctness: q.correctness || 0,
      })),
    })
  } catch (error) {
    return res.status(500).json({message:`failed to finish Interview ${error}`})
  }
}


export const getMyInterviews = async (req, res) => {
  try {
    const interviews = await Interview.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .select("role experience mode finalScore status createdAt questions");

    // Bug fix: Recalculate finalScore on-the-fly for old interviews where it was never saved
    const result = interviews.map(interview => {
      let finalScore = interview.finalScore || 0;

      if (finalScore === 0 && interview.questions?.length > 0) {
        const totalQ = interview.questions.length;
        let totalConf = 0, totalComm = 0, totalCorr = 0;
        interview.questions.forEach(q => {
          totalConf += q.confidence || 0;
          totalComm += q.communication || 0;
          totalCorr += q.correctness || 0;
        });
        finalScore = Number(((totalConf + totalComm + totalCorr) / (totalQ * 3)).toFixed(1));
      }

      return {
        _id: interview._id,
        role: interview.role,
        experience: interview.experience,
        mode: interview.mode,
        status: interview.status,
        createdAt: interview.createdAt,
        finalScore,
      };
    });

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ message: `failed to find currentUser Interview ${error}` })
  }
}

export const getInterviewReport = async (req,res) => {
  try {
    if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
      return res.status(404).json({ message: "Interview not found." });
    }
    const interview = await Interview.findOne({ _id: req.params.id, userId: req.userId });

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }


    const totalQuestions = interview.questions.length;

    let totalConfidence = 0;
    let totalCommunication = 0;
    let totalCorrectness = 0;

    interview.questions.forEach((q) => {
      totalConfidence += q.confidence || 0;
      totalCommunication += q.communication || 0;
      totalCorrectness += q.correctness || 0;
    });
    const avgConfidence = totalQuestions
      ? totalConfidence / totalQuestions
      : 0;

    const avgCommunication = totalQuestions
      ? totalCommunication / totalQuestions
      : 0;

    const avgCorrectness = totalQuestions
      ? totalCorrectness / totalQuestions
      : 0;

    // Bug fix: Recalculate finalScore from question data in case it was never saved
    const finalScore = interview.finalScore || Number((
      interview.questions.reduce((sum, q) => sum + (q.score || 0), 0) / Math.max(totalQuestions, 1)
    ).toFixed(1));

    return res.json({
      finalScore,
      confidence: Number(avgConfidence.toFixed(1)),
      communication: Number(avgCommunication.toFixed(1)),
      correctness: Number(avgCorrectness.toFixed(1)),
      questionWiseScore: interview.questions.map(q => ({
        question: q.question,
        score: q.score || 0,
        feedback: q.feedback || "",
        confidence: q.confidence || 0,
        communication: q.communication || 0,
        correctness: q.correctness || 0,
      }))
    });

  } catch (error) {
    return res.status(500).json({message:`failed to find currentUser Interview report ${error}`})
  }
}




