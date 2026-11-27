
import React, { useState, useEffect } from "react";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaTimes,
  FaQrcode,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import QRCode from "qrcode";
import axios from "axios";
import { ServerUrl } from "../App";
import { useDispatch } from "react-redux";
import { setUserData } from "../redux/userSlice";

function Pricing() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [selectedPlan, setSelectedPlan] = useState("basic");
  const [activePlan, setActivePlan] = useState(null);
  const [showQR, setShowQR] = useState(false);
  const [qrImage, setQrImage] = useState("");
  const [qrError, setQrError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const plans = [
    {
      id: "free",
      name: "Free",
      price: "₹0",
      credits: 100,
      description:
        "Perfect for beginners starting interview preparation.",
      features: [
        "100 AI Interview Credits",
        "Basic Performance Report",
        "Voice Interview Access",
        "Limited History Tracking",
      ],
      default: true,
    },
    {
      id: "basic",
      name: "Starter Pack",
      price: "₹100",
      credits: 150,
      description:
        "Great for focused practice and skill improvement.",
      features: [
        "150 AI Interview Credits",
        "Detailed Feedback",
        "Performance Analytics",
        "Full Interview History",
      ],
    },
    {
      id: "pro",
      name: "Pro Pack",
      price: "₹500",
      credits: 650,
      description:
        "Best value for serious job preparation.",
      features: [
        "650 AI Interview Credits",
        "Advanced AI Feedback",
        "Skill Trend Analysis",
        "Priority AI Processing",
      ],
      badge: "Best Value",
    },
  ];

  // Generate QR code whenever a plan is selected
  useEffect(() => {
    if (!showQR || !activePlan) return;

    const qrContent = [
      "CareerBit Demo QR",
      `Plan: ${activePlan.name}`,
      `Amount: ${activePlan.price}`,
      `Credits: ${activePlan.credits}`,
      "Simulated transaction only",
    ].join("\n");

    QRCode.toDataURL(qrContent, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "H",
    })
      .then((url) => {
        setQrImage(url);
        setQrError("");
      })
      .catch((err) => {
        console.error("QR generation failed:", err);
        setQrError("Unable to generate QR code.");
      });
  }, [showQR, activePlan]);

  // Open QR screen immediately
  const handleProceed = (plan) => {
    setSelectedPlan(plan.id);
    setActivePlan(plan);
    setQrImage("");
    setQrError("");
    setError("");
    setShowQR(true);
  };

  // Close QR screen
  const closeQR = () => {
    if (loading) return;

    setShowQR(false);
    setActivePlan(null);
    setQrImage("");
    setQrError("");
    setError("");
  };

  // Activate demo credits through backend
  const handleDemoActivation = async () => {
    if (!activePlan || loading) return;

    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please log in again to activate your plan.");
        return;
      }

      const result = await axios.post(
        ServerUrl + "/api/payment/demo-activate",
        {
          planId: activePlan.id,
        },
        {
          withCredentials: true,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!result.data || !result.data.user) {
        throw new Error("Updated user information was not returned.");
      }

      // Update Redux user data
      dispatch(setUserData(result.data.user));

      alert(
        `${activePlan.name} activated successfully!\n${activePlan.credits} credits added.`
      );

      setShowQR(false);
      setActivePlan(null);

      navigate("/");

    } catch (err) {
      console.error("Demo activation error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to activate demo credits."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-emerald-50 py-16 px-6">

      {/* Pricing Header */}
      <div className="max-w-6xl mx-auto mb-14 flex items-start gap-4">

        <button
          onClick={() => navigate("/")}
          className="mt-2 p-3 rounded-full bg-white shadow hover:shadow-md transition"
        >
          <FaArrowLeft className="text-gray-600" />
        </button>

        <div className="text-center w-full">
          <h1 className="text-4xl font-bold text-gray-800">
            Choose Your Plan
          </h1>

          <p className="text-gray-500 mt-3 text-lg">
            Flexible pricing to match your interview preparation goals.
          </p>
        </div>

      </div>

      {/* Pricing Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">

        {plans.map((plan) => {
          const isSelected = selectedPlan === plan.id;

          return (
            <motion.div
              key={plan.id}
              whileHover={!plan.default ? { scale: 1.03 } : {}}
              className={`relative rounded-3xl p-8 transition-all duration-300 border ${
                isSelected
                  ? "border-emerald-600 shadow-2xl bg-white"
                  : "border-gray-200 bg-white shadow-md"
              }`}
            >

              {plan.badge && (
                <div className="absolute top-6 right-6 bg-emerald-600 text-white text-xs px-4 py-1 rounded-full shadow">
                  {plan.badge}
                </div>
              )}

              {plan.default && (
                <div className="absolute top-6 right-6 bg-gray-200 text-gray-700 text-xs px-3 py-1 rounded-full">
                  Default
                </div>
              )}

              <h3 className="text-xl font-semibold text-gray-800">
                {plan.name}
              </h3>

              <div className="mt-4">
                <span className="text-3xl font-bold text-emerald-600">
                  {plan.price}
                </span>

                <p className="text-gray-500 mt-1">
                  {plan.credits} Credits
                </p>
              </div>

              <p className="text-gray-500 mt-4 text-sm leading-relaxed">
                {plan.description}
              </p>

              <div className="mt-6 space-y-3 text-left">
                {plan.features.map((feature, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3"
                  >
                    <FaCheckCircle className="text-emerald-500 text-sm" />

                    <span className="text-gray-700 text-sm">
                      {feature}
                    </span>
                  </div>
                ))}
              </div>

              {!plan.default && (
                <button
                  onClick={() => handleProceed(plan)}
                  disabled={loading}
                  className="w-full mt-8 py-3 rounded-xl font-semibold transition bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  View QR Code
                </button>
              )}

            </motion.div>
          );
        })}

      </div>

      {/* QR Code Modal */}
      {showQR && activePlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
          onClick={closeQR}
        >

          <div
            className="relative w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >

            {/* Close Button */}
            <button
              onClick={closeQR}
              disabled={loading}
              className="absolute right-5 top-5 rounded-full bg-gray-100 p-3 hover:bg-gray-200"
            >
              <FaTimes className="text-gray-600" />
            </button>

            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
              <FaQrcode className="text-emerald-600 text-2xl" />
            </div>

            <h2 className="text-2xl font-bold text-gray-800">
              {activePlan.name}
            </h2>

            <p className="mt-2 text-gray-500">
              CareerBit Plan QR Code
            </p>

            {/* Plan Details */}
            <div className="mt-5 rounded-xl bg-emerald-50 p-4">
              <p className="text-3xl font-bold text-emerald-600">
                {activePlan.price}
              </p>

              <p className="mt-1 text-gray-600">
                {activePlan.credits} Interview Credits
              </p>
            </div>

            {/* QR Image */}
            <div className="mx-auto mt-6 flex min-h-[260px] w-full items-center justify-center rounded-2xl border border-gray-200 bg-white p-4">

              {qrImage ? (
                <img
                  src={qrImage}
                  alt="CareerBit Demo QR"
                  className="h-60 w-60"
                />
              ) : qrError ? (
                <p className="text-sm text-red-600">
                  {qrError}
                </p>
              ) : (
                <p className="text-gray-500">
                  Generating QR code...
                </p>
              )}

            </div>

            <p className="mt-5 text-sm font-medium text-emerald-700">
              Demo QR Generated
            </p>

            <p className="mt-2 text-xs leading-relaxed text-gray-500">
              This is a simulated transaction for project demonstration.
              No real payment is collected.
            </p>

            {/* Error Message */}
            {error && (
              <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Demo Activation Button */}
            <button
              onClick={handleDemoActivation}
              disabled={loading || !qrImage}
              className="mt-6 w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading
                ? "Adding Credits..."
                : "Continue in Demo Mode"}
            </button>

            <button
              onClick={closeQR}
              disabled={loading}
              className="mt-3 w-full py-3 text-gray-600 hover:text-gray-900 disabled:opacity-50"
            >
              Cancel
            </button>

          </div>
        </div>
      )}

    </div>
  );
}

export default Pricing;
