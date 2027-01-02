import React from "react";

const navigation = [
  { name: "Home", href: "/" },
  { name: "Sanjib Das", href: "/about" },
  { name: "Research Interests", href: "/research-interests" },
  { name: "Research Experience", href: "/research-experience" },
  { name: "Publications", href: "/publications" },
  { name: "Academic Training", href: "/academic-training" },
  { name: "Team", href: "/team" },
];

export default function Navbar() {
  return (
    <header className="site-header">
      <nav className="navbar">

        <a href="/" className="site-name">
          Sanjib Das
        </a>

        <div className="nav-links">

          {navigation.map((item) => (
            <a key={item.name} href={item.href}>
              {item.name}
            </a>
          ))}

          {/* CV */}
          <a
            href="/documents/Sanjib_Das_CV.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            CV ↗
          </a>

          {/* GitHub */}
          <a
            href="https://github.com/QC-sanjib"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub ↗
          </a>

        </div>
      </nav>
    </header>
  );
}