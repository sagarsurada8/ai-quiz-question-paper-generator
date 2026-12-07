# AI Quiz and Question Paper Generator

An AI-powered web application that automatically generates quizzes and question papers from uploaded PDF documents using Generative AI.

The project helps students and educators save time by transforming study materials into structured questions and downloadable question papers.

## 🚀 Features

- **PDF Upload:** Upload PDF documents containing study materials.
- **AI Question Generation:** Automatically generate questions from uploaded content using Generative AI.
- **Quiz Generation:** Create quizzes based on the uploaded PDF.
- **Question Paper Generation:** Generate structured question papers for exam preparation.
- **PDF Export:** Download generated question papers in PDF format.
- **Interactive Frontend:** User-friendly web interface for managing the generation process.
- **Automated Content Processing:** Extract text from PDF documents and use it as input for AI generation.

## 🛠️ Technologies Used

### Frontend
- React.js
- Next.js
- JavaScript
- Bootstrap
- HTML5
- CSS3

### Backend
- Python
- Flask / Python backend
- Generative AI API

### Other Tools
- Git
- GitHub
- PDF Processing Libraries

## 📂 Project Structure

```text
AI_Quiz_Generator/
│
├── frontend/              # Frontend application
│
├── backend/               # Backend application
│
├── app.py                 # Main backend application (if applicable)
├── database.py            # Database configuration (if applicable)
├── requirements.txt       # Python dependencies
├── .gitignore             # Git ignored files
└── README.md              # Project documentation
```

*Note: Update the folder and file names above if your actual project structure is different.*

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/sagarsurada8/ai-quiz-question-paper-generator.git
```

### 2. Navigate to the Project Folder

```bash
cd ai-quiz-question-paper-generator
```

### 3. Set Up the Python Backend

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

Install the required packages:

```bash
pip install -r requirements.txt
```

### 4. Configure the API Key

Create a `.env` file in the appropriate backend directory and add your Generative AI API key:

```env
GEMINI_API_KEY=your_api_key_here
```

Replace `your_api_key_here` with your actual API key.

**Important:** Never upload your `.env` file or expose your API key on GitHub.

### 5. Start the Backend

Run the backend entry-point file:

```bash
python app.py
```

### 6. Start the Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

```text
http://localhost:3000
```

## 🔄 How It Works

1. Upload a PDF document containing educational content.
2. The application extracts text from the uploaded PDF.
3. The extracted content is sent to the Generative AI model.
4. AI generates relevant quiz questions or question paper content.
5. The generated questions are displayed in the application.
6. Generate and download the question paper as a PDF.

## 🎯 Project Objectives

- Automate quiz and question paper creation.
- Reduce manual effort in preparing examination questions.
- Make learning and exam preparation easier.
- Use Generative AI for educational content generation.
- Provide an accessible and interactive learning tool.

## 🔮 Future Enhancements

- Multiple-choice, short-answer, and long-answer question generation.
- Difficulty-level selection (Easy, Medium, Hard).
- Subject-wise question generation.
- User authentication and quiz history.
- Online quiz evaluation and scoring.
- Support for additional document formats.
- Cloud deployment.

## 👨‍💻 Author

**Sagar Surada**

GitHub: [@sagarsurada8](https://github.com/sagarsurada8)

## 📜 License

This project is developed for educational and academic purposes.
