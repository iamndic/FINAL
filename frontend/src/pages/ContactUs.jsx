// src/pages/ContactUs.jsx
import Card from "../components/Card";
import Button from "../components/Button";
import Input from "../components/Input";
import { useState } from "react";

export default function ContactUs() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent(form.subject.trim() || "WaterLeak Support Request");
    const body = encodeURIComponent(
      `Name: ${form.name.trim()}\nEmail: ${form.email.trim()}\n\n${form.message.trim()}`
    );
    window.location.assign(`mailto:support@waterleak.local?subject=${subject}&body=${body}`);
    setSubmitted(true);
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Contact Us</h1>
          <p className="text-xl text-emerald-100 max-w-2xl">
            Have questions or feedback? We'd love to hear from you. Reach out to our team.
          </p>
        </div>
      </section>

      {/* Contact Content */}
      <section className="py-16 md:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-3 gap-12">
          {/* Contact Info */}
          <div className="md:col-span-1">
            <div className="space-y-8">
              {/* Phone */}
              <Card icon="📞" title="Phone" className="text-left">
                <p className="text-gray-600">+255 773 446 814</p>
                <p className="text-sm text-gray-500 mt-2">Available Monday to Friday, 8am - 5pm EAT</p>
              </Card>

              {/* Email */}
              <Card icon="📧" title="Email" className="text-left">
                <p className="text-gray-600">support@waterleak.local</p>
                <p className="text-sm text-gray-500 mt-2">We respond within 24 hours</p>
              </Card>

              {/* Location */}
              <Card icon="📍" title="Office Location" className="text-left">
                <p className="text-gray-600">Bungi, Zanzibar</p>
                <p className="text-sm text-gray-600">South & Central Region</p>
                <p className="text-sm text-gray-600">Tanzania</p>
              </Card>

              {/* Social */}
              <Card icon="🌐" title="Follow Us" className="text-left">
                <div className="flex gap-3 mt-2">
                  <span className="text-emerald-600 font-semibold text-sm">Facebook</span>
                  <span className="text-emerald-600 font-semibold text-sm">Twitter</span>
                  <span className="text-emerald-600 font-semibold text-sm">Instagram</span>
                </div>
              </Card>
            </div>
          </div>

          {/* Contact Form */}
          <div className="md:col-span-2">
            <Card className="shadow-xl">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Send us a Message</h2>
                <p className="text-gray-600 text-sm mt-1">Fill out the form below and we'll get back to you soon</p>
              </div>

              {submitted && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-green-700 font-medium">✓ Your email app was opened to send the message.</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="John Doe"
                    required
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm(p => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                    required
                  />
                </div>

                <Input
                  label="Subject"
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm(p => ({ ...p, subject: e.target.value }))}
                  placeholder="How can we help?"
                  required
                />

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={form.message}
                    onChange={(e) => setForm(p => ({ ...p, message: e.target.value }))}
                    placeholder="Tell us more about your inquiry..."
                    rows={6}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  className="mt-6"
                >
                  Send Message
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="bg-gray-50 py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">Still have questions?</h2>
            <p className="text-gray-600 mt-2">Check our frequently asked questions</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <Card title="How do I report a leak?" className="text-left">
              <p className="text-gray-600">Sign in to your account, then use the "Report Leak" feature with the location and description of the leak.</p>
            </Card>

            <Card title="What is the response time?" className="text-left">
              <p className="text-gray-600">Our team typically responds to inquiries within 24 hours on business days. For urgent matters, please call our phone number.</p>
            </Card>

            <Card title="Is there a mobile app?" className="text-left">
              <p className="text-gray-600">Currently, WaterLeak is available as a web application that works on all devices. Mobile apps may be available in the future.</p>
            </Card>

            <Card title="How is my data protected?" className="text-left">
              <p className="text-gray-600">We use industry-standard encryption and security practices to protect all personal information. Your privacy is our priority.</p>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
