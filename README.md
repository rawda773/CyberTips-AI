# CyberTips AI – AI-Powered Cybersecurity Tips Generator

**Building a Safer Digital World Through AI-Powered Cybersecurity Awareness.**

## About the Project

CyberTips AI is an AI-powered cybersecurity awareness platform designed to help individuals improve their cybersecurity knowledge and develop safer online habits.

The platform provides personalized cybersecurity tips and an interactive AI-powered chatbot to help users understand common cyber threats and learn how to protect themselves online.

The project aims to make cybersecurity awareness more accessible, particularly for students, employees, and the general public in Somaliland.

## Project Objectives

The main objective of CyberTips AI is to develop an AI-powered platform that generates cybersecurity awareness tips and provides interactive guidance to improve users' online safety.

Specific objectives include:

- Providing personalized cybersecurity advice using Artificial Intelligence.
- Increasing awareness of common cybersecurity threats.
- Educating users about safe internet practices.
- Helping users recognize phishing and other online attacks.
- Making cybersecurity information accessible to non-technical users.
- Supporting cybersecurity awareness through an interactive AI chatbot.

## Key Features

### 1. AI-Powered Cybersecurity Tips

Provides personalized cybersecurity guidance covering topics such as:

- Password security and management.
- Phishing prevention.
- Data protection and privacy.
- Safe browsing practices.
- Malware awareness.
- Social engineering attacks.
- General online safety.

### 2. AI-Powered Cybersecurity Chatbot

An interactive chatbot that allows users to ask cybersecurity-related questions and receive AI-generated guidance through OpenRouter API integration.

### 3. Cybersecurity News

Provides cybersecurity news and updates to help users stay informed about emerging threats and security developments.

### 4. User Authentication

Provides user registration and login functionality to support secure access to the platform.

### 5. Multi-Factor Authentication (MFA)

Includes an additional authentication verification step to improve account security.

- One-Time Password (OTP) verification.
- Generates a verification code during the authentication process.
- Displays the OTP code in the VS Code terminal during development.
- Requires users to enter the OTP code to complete verification.
- Adds an additional layer of protection beyond password authentication.

### 6. User Dashboard

Allows registered users to access platform features and manage their cybersecurity learning activities.

### 7. Admin Dashboard

Provides administrative functionality for managing platform content and monitoring relevant system activities.

### 8. Bookmarks

Allows users to save useful cybersecurity tips for future reference.

## Technologies Used

### Frontend
- React.js
- Vite
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- MongoDB

### Artificial Intelligence
- OpenRouter API
- AI Model Integration

### Authentication and Security
- JSON Web Tokens (JWT)
- Multi-Factor Authentication (MFA)
- One-Time Password (OTP) Verification
- HTTP-only Cookies
- Password Protection

### Development Tools
- Visual Studio Code
- Git
- GitHub
- Postman

## System Architecture

CyberTips AI follows a client-server architecture.

**Frontend**
- Provides the user interface.
- Communicates with backend APIs.
- Displays cybersecurity tips and AI-generated responses.

**Backend**
- Handles API requests.
- Manages authentication and authorization.
- Processes application logic.
- Integrates with AI services.

**Database**
- MongoDB stores application data, including user and platform information.

**AI Integration**
- OpenRouter API connects the platform to an AI language model to generate cybersecurity guidance and chatbot responses.

## Target Users

CyberTips AI is designed for:

- University and college students.
- Employees and organizations.
- Beginner internet users.
- Individuals interested in cybersecurity.
- Communities seeking to improve cybersecurity awareness.

## Project Purpose

Cybersecurity threats such as phishing, malware, ransomware, and social engineering continue to affect internet users worldwide.

Many individuals lack sufficient knowledge to identify and prevent these threats.

CyberTips AI aims to address this challenge by providing accessible and interactive AI-powered cybersecurity education.

The project particularly focuses on supporting cybersecurity awareness within Somaliland communities.

## Installation and Setup

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/rawda773/CyberTips-AI.git
```

### 2. Navigate to the Project Directory

```bash
cd CyberTips-AI
```

### 3. Install Backend Dependencies

```bash
cd server
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the server directory using `.env.example` as a reference.

Configure the required environment variables, including:

- MongoDB connection string.
- JWT secrets.
- OpenRouter API key.
- Email configuration, if required.
- Other application settings.

Never upload your actual `.env` file, API keys, passwords, or other sensitive credentials to GitHub.

### 5. Start the Backend

Use the development command configured in the server's `package.json`, for example:

```bash
npm run dev
```

### 6. Install Frontend Dependencies

Open another terminal and navigate to the client directory:

```bash
cd client
npm install
```

### 7. Start the Frontend

```bash
npm run dev
```

Open the local URL displayed in your terminal to access the application.

**Note:** Check the `package.json` files in the client and server directories for the exact available commands.

## Security Considerations

CyberTips AI incorporates security-related features and practices, including:

- Password-based user authentication.
- OTP verification as an additional authentication step.
- JWT-based authentication.
- HTTP-only cookie handling.
- Environment variables for sensitive configuration.
- Separation of frontend and backend components.

## Future Improvements

Potential improvements for future versions include:

- Expanding cybersecurity learning resources.
- Adding interactive cybersecurity awareness quizzes.
- Improving AI response accuracy.
- Introducing additional cybersecurity topics.
- Enhancing platform performance and security.
- Integrating the platform with educational institutions.

## Academic Project

CyberTips AI was developed as a Bachelor's degree final-year project at **Amoud University**, Faculty of ICT, Department of Cybersecurity.

The project demonstrates the practical application of Artificial Intelligence, web development, and cybersecurity awareness to address real-world online safety challenges.

## Author & Developer

**Roda Abdirashid Hashi**

- **University:** Amoud University
- **Faculty:** Faculty of ICT
- **Department:** Cybersecurity
- **Degree:** Bachelor's Degree in Cybersecurity
- **Project:** CyberTips AI – AI-Powered Cybersecurity Tips Generator


This project was designed and developed by Roda Abdirashid Hashi as a Bachelor's degree final-year project at Amoud University.

## Repository

**GitHub:** https://github.com/rawda773/CyberTips-AI

---

**CyberTips AI – Building a Safer Digital World Through AI-Powered Cybersecurity Awareness.**
