import { Facebook, Instagram, Mail, Phone, Twitter } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <h2>OyeLeLo</h2>
          <p>Thoughtfully crafted goods for everyday living.</p>
          <div className="footer-socials">
            <a href="#" aria-label="Instagram"><Instagram size={18} /></a>
            <a href="#" aria-label="Facebook"><Facebook size={18} /></a>
            <a href="#" aria-label="Twitter"><Twitter size={18} /></a>
          </div>
        </div>
        <div>
          <h3>Shop</h3>
          <a href="#shop">All Products</a>
          <a href="#shop">New Arrivals</a>
          <a href="#shop">Best Sellers</a>
        </div>
        <div>
          <h3>Help</h3>
          <a href="#faq">FAQs</a>
          <a href="#shipping">Shipping & Returns</a>
          <a href="#contact">Contact Us</a>
        </div>
        <div>
          <h3>Contact</h3>
          <a href="mailto:support@oyelelo.com"><Mail size={16} /> support@oyelelo.com</a>
          <a href="tel:+919999999999"><Phone size={16} /> +91 99999 99999</a>
        </div>
      </div>
      <div className="footer-bottom">© {new Date().getFullYear()} OyeLeLo. All rights reserved.</div>
    </footer>
  );
}
