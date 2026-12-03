
import mongoose from "mongoose";

const questionsSchema = mongoose.Schema({
  question: String,
  difficulty: String,
  timeLimit: Number,
  answer: String,
  feedback: String,
  score: { type: Number, default: 0 },
  confidence: { type: Number, default: 0 },
  communication: { type: Number, default: 0 },
  correctness: { type: Number, default: 0 }
});

// Proctoring violation schema
const violationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      "FACE_MISSING",
      "MULTIPLE_FACES",
      "LOOKING_AWAY",
      "TAB_SWITCH"
    ],
    required: true,
  },
  questionIndex: {
    type: Number,
    default: 0,
  },
  durationSec: {
    type: Number,
    default: 0,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

const interviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  role: {
    type: String,
    required: true,
  },
  experience: {
    type: String,
    required: true,
  },
  mode: {
    type: String,
    enum: ["HR", "Technical"],
    required: true,
  },
  resumeText: {
    type: String,
  },
  questions: [questionsSchema],
  finalScore: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ["Incompleted", "completed"],
    default: "Incompleted",
  },

  // AI Proctoring data
  proctoring: {
    enabled: {
      type: Boolean,
      default: false,
    },
    integrityScore: {
      type: Number,
      default: 100,
    },
    recordingUrl: {
      type: String,
      default: "",
    },
    violations: {
      type: [violationSchema],
      default: [],
    },
  },

}, { timestamps: true });

const Interview = mongoose.model("Interview", interviewSchema);

export default Interview;
