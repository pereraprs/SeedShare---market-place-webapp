import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./style/SellerRegister.css";

const SellerRegister = () => {
  const navigate = useNavigate();
  const { updateSeller } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    nic_number: "",
    full_name: "",
    permanent_address: "",
    shop_name: "",
    shop_description: "",
    location: "",
    business_type: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const validateStep1 = () => {
    if (!formData.nic_number || !formData.full_name || !formData.permanent_address) {
      setError("Please fill in all identity fields.");
      return false;
    }
    const nicRegex = /^(\d{9}[VvXx]|\d{12})$/;
    if (!nicRegex.test(formData.nic_number)) {
      setError("Invalid NIC. Use old format (123456789V) or new format (12 digits).");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.shop_name) {
      setError("Shop name is required.");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep1()) {
      setStep(2);
      setError("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep2()) return;

    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/auth/register-seller", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Registration failed.");
      } else {
        // Save new token and seller info to context
        localStorage.setItem("token", data.token);
        updateSeller(data.seller);

        setSuccess("Seller registration submitted! Pending approval.");
        setTimeout(() => navigate("/"), 2500);
      }
    } catch (err) {
      setError("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sr-page">
      <div className="sr-bg-circle sr-bg-circle--1" />
      <div className="sr-bg-circle sr-bg-circle--2" />

      <div className="sr-container">
        {/* Header */}
        <div className="sr-header">
          <div className="sr-logo">🌱</div>
          <h1 className="sr-title">Become a Seller</h1>
          <p className="sr-subtitle">Join the SeedShare marketplace and grow your business</p>
        </div>

        {/* Step Indicator */}
        <div className="sr-steps">
          <div className={`sr-step ${step >= 1 ? "sr-step--active" : ""} ${step > 1 ? "sr-step--done" : ""}`}>
            <div className="sr-step__circle">
              {step > 1 ? <span>✓</span> : <span>1</span>}
            </div>
            <span className="sr-step__label">Identity</span>
          </div>
          <div className="sr-step__line" />
          <div className={`sr-step ${step >= 2 ? "sr-step--active" : ""}`}>
            <div className="sr-step__circle"><span>2</span></div>
            <span className="sr-step__label">Shop Info</span>
          </div>
        </div>

        {/* Form Card */}
        <div className="sr-card">
          {error && <div className="sr-alert sr-alert--error">{error}</div>}
          {success && <div className="sr-alert sr-alert--success">{success}</div>}

          {/* Step 1 */}
          {step === 1 && (
            <div className="sr-form-section">
              <h2 className="sr-section-title">
                <span className="sr-section-icon">🪪</span>
                Identity Verification
              </h2>
              <p className="sr-section-desc">
                This information is used to verify your identity and kept secure.
              </p>

              <div className="sr-field">
                <label className="sr-label">Full Name <span>*</span></label>
                <input className="sr-input" type="text" name="full_name"
                  placeholder="As per NIC" value={formData.full_name} onChange={handleChange} />
              </div>

              <div className="sr-field">
                <label className="sr-label">NIC Number <span>*</span></label>
                <input className="sr-input" type="text" name="nic_number"
                  placeholder="123456789V or 200012345678"
                  value={formData.nic_number} onChange={handleChange} />
                <small className="sr-hint">Old format: 9 digits + V/X &nbsp;|&nbsp; New format: 12 digits</small>
              </div>

              <div className="sr-field">
                <label className="sr-label">Permanent Address <span>*</span></label>
                <textarea className="sr-input sr-textarea" name="permanent_address"
                  placeholder="No. 12, Main Street, Colombo" rows={3}
                  value={formData.permanent_address} onChange={handleChange} />
              </div>

              <button className="sr-btn sr-btn--primary" onClick={handleNext}>
                Continue to Shop Info →
              </button>
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <form className="sr-form-section" onSubmit={handleSubmit}>
              <h2 className="sr-section-title">
                <span className="sr-section-icon">🏪</span>
                Shop Details
              </h2>
              <p className="sr-section-desc">Tell buyers about your shop and what you sell.</p>

              <div className="sr-field">
                <label className="sr-label">Shop Name <span>*</span></label>
                <input className="sr-input" type="text" name="shop_name"
                  placeholder="e.g. Kasun's Organic Seeds"
                  value={formData.shop_name} onChange={handleChange} />
              </div>

              <div className="sr-field">
                <label className="sr-label">Shop Description</label>
                <textarea className="sr-input sr-textarea" name="shop_description"
                  placeholder="Tell buyers what you sell..." rows={3}
                  value={formData.shop_description} onChange={handleChange} />
              </div>

              <div className="sr-row">
                <div className="sr-field">
                  <label className="sr-label">Location</label>
                  <input className="sr-input" type="text" name="location"
                    placeholder="e.g. Kandy" value={formData.location} onChange={handleChange} />
                </div>
                <div className="sr-field">
                  <label className="sr-label">Business Type</label>
                  <select className="sr-input sr-select" name="business_type"
                    value={formData.business_type} onChange={handleChange}>
                    <option value="">Select type</option>
                    <option value="Individual">Individual</option>
                    <option value="Small Business">Small Business</option>
                    <option value="Farm">Farm</option>
                    <option value="Cooperative">Cooperative</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="sr-actions">
                <button type="button" className="sr-btn sr-btn--secondary" onClick={() => setStep(1)}>
                  ← Back
                </button>
                <button type="submit" className="sr-btn sr-btn--primary" disabled={loading}>
                  {loading ? <span className="sr-spinner" /> : "Submit Registration 🌱"}
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="sr-login-link">
          Already a seller? <a href="/login">Login here</a>
        </p>
      </div>
    </div>
  );
};

export default SellerRegister;