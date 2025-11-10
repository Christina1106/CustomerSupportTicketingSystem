import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import "./Home.css";

const Home = () => {
  const testimonials = [
    {
      name: "John",
      feedback:
        "CSTS revolutionized our support system. Our response time dropped by 45% within weeks!",
      image: "https://cdn-icons-png.flaticon.com/512/4140/4140048.png",
    },
    {
      name: "Ritika",
      feedback:
        "Real-time tracking and analytics make managing agents effortless.",
      image: "https://cdn-icons-png.flaticon.com/512/4322/4322991.png",
    },
    {
      name: "Priya",
      feedback:
        "The dashboard is clean, fast, and built for scale. Our clients love it!",
      image: "https://cdn-icons-png.flaticon.com/512/4140/4140051.png",
    },
  ];

  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setIndex((p) => (p + 1) % testimonials.length), 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="home-wrapper">
    <div className="container"></div>
      <section className="home-hero">
        <div className="hero-left">
          <h1>
            Empower Your <span>Support Team</span> in Real Time 🚀
          </h1>
          <p>
            Streamline customer communication, manage tickets, and track
            performance — all in one platform built for modern support teams.
          </p>
          <div className="hero-buttons">
            <Link to="/login" className="btn primary-btn">Get Started</Link>
            <Link to="/register" className="btn primary-btn">Create Free Account</Link>
          </div>
        </div>

        <div className="hero-right">
          <img
            src="/images/helpdesk-illustration.jpg"
            alt="Customer Support Illustration"
            loading="lazy"
          />
        </div>
      </section>

      <section className="home-features">
        <h2>💡 Why Choose CSTS?</h2>
        <div className="features-grid">
          <div className="feature-card">
            <img src="https://cdn-icons-png.flaticon.com/512/2170/2170155.png" alt="Instant Support"/>
            <h3>Real-Time Support</h3>
            <p>Manage and respond to tickets live with zero delays.</p>
          </div>
          <div className="feature-card">
            <img src="https://cdn-icons-png.flaticon.com/512/3135/3135715.png" alt="Analytics" />
            <h3>Smart Analytics</h3>
            <p>Measure agent performance and track resolution time.</p>
          </div>
          <div className="feature-card">
            <img src="https://cdn-icons-png.flaticon.com/512/1250/1250594.png" alt="Dashboard" />
            <h3>Role-Based Dashboards</h3>
            <p>Admin, Agent, and Customer panels — secure and easy.</p>
          </div>
        </div>
      </section>

      <section className="testimonials">
        <h2>💬 What Our Clients Say</h2>
        <div className="testimonial-grid">
          {testimonials.map((t, i) => (
            <div className="testimonial-card" key={i}>
              <img src={t.image} alt={t.name} className="testimonial-img" />
              <p className="testimonial-text">“{t.feedback}”</p>
              <h4>{t.name}</h4>
            </div>
          ))}
        </div>
      </section>

      <footer className="home-footer">
        <div className="footer-content">
          <p>© 2025 CSTS | Built for Modern Support Teams 💙</p>
          <div className="footer-links">
            <Link to="/">Privacy Policy</Link>
            <Link to="/">Terms of Service</Link>
            <Link to="/">Contact Us</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
