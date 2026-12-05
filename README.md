# 🎰 Casino – Interactive Web Experience

An interactive, visually immersive casino-themed web application designed with modern UI aesthetics, fluid animations, and dynamic user interactions.

## ✨ Overview

This project explores a modern casino-inspired digital experience, combining liquid distortion effects, glassmorphism, and interactive UI components to create an engaging user interface.

The application aims to deliver a visually rich experience while maintaining responsiveness, usability, and a structured backend architecture.

## 🎨 Design Philosophy

The website follows two primary design themes:

- **Liquid Distortion:** Interactive visual effects that respond to cursor movement. Images and visual elements distort when hovered over and smoothly return to their original state when the cursor leaves.
- **Glassmorphism:** Translucent panels, frosted-glass surfaces, subtle borders, and layered depth effects.

### UI Characteristics
- Smooth transitions and animations.
- Interactive image distortion.
- Glass-style dashboard components.
- Responsive layouts.
- Dynamic cards with physics-inspired interactions.
- Modern typography and visual hierarchy.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend framework |
| Vite | Development and build tool |
| JavaScript | Application logic |
| CSS | Styling and animations |
| Supabase | Backend and database |
| Git & GitHub | Version control |
| Vercel | Deployment |

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed:

- Node.js
- npm
- Git

### Installation

1. Clone the repository:

   ```bash
   git clone YOUR_REPOSITORY_URL
   ```

2. Navigate into the project directory:

   ```bash
   cd YOUR_PROJECT_FOLDER
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL provided by Vite in your browser.

## 🔐 Backend Configuration

The project uses Supabase for backend services.

Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Never commit private credentials or service-role keys to GitHub.

## 📁 Project Structure

```text
project/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   ├── styles/
│   ├── App.jsx
│   └── main.jsx
├── .env
├── .gitignore
├── index.html
├── package.json
└── README.md
```

*Update this structure to match the actual repository.*

## ⚙️ Core Requirements

- [ ] Responsive frontend.
- [ ] Liquid distortion interaction.
- [ ] Glassmorphism dashboard.
- [ ] Interactive cards and animations.
- [ ] Supabase database integration.
- [ ] Admin portal.
- [ ] Authentication and access control, if required.
- [ ] Deployment and production testing.

## 🌐 Deployment

The project can be deployed using Vercel.

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Configure the environment variables.
4. Set the build command to `npm run build`.
5. Set the output directory to `dist`.
6. Deploy the application.

## 👥 Contributors

Developed as a collaborative project.

Add team member names and responsibilities here.

## 📄 License

This project is developed for educational and demonstration purposes.
