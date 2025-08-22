import React, { useState, useCallback } from 'react';
import { Difficulty, Question, Operation } from './types';
import { generateQuestion } from './services/geminiService';
import { playAudio, CORRECT_ANSWER_SOUND_URL, INCORRECT_ANSWER_SOUND_URL } from './services/audioService';
import Header from './components/Header';
import DifficultySelector from './components/DifficultySelector';
import OperationSelector from './components/OperationSelector';
import Scoreboard from './components/Scoreboard';
import QuestionCard from './components/QuestionCard';
import LoadingSpinner from './components/LoadingSpinner';

const TOTAL_QUESTIONS = 10;

enum GameState {
    SelectOperation,
    SelectDifficulty,
    Playing,
    GameOver,
}

const App: React.FC = () => {
    const [gameState, setGameState] = useState<GameState>(GameState.SelectOperation);
    const [operation, setOperation] = useState<Operation | null>(null);
    const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
    const [question, setQuestion] = useState<Question | null>(null);
    const [userAnswer, setUserAnswer] = useState<string>('');
    const [score, setScore] = useState<number>(0);
    const [questionNumber, setQuestionNumber] = useState<number>(0);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isAnswered, setIsAnswered] = useState<boolean>(false);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

    const fetchNewQuestion = useCallback(async (selectedDifficulty: Difficulty, selectedOperation: Operation) => {
        setIsLoading(true);
        setIsCorrect(null);
        setUserAnswer('');
        setIsAnswered(false);
        const newQuestion = await generateQuestion(selectedDifficulty, selectedOperation);
        setQuestion(newQuestion);
        setQuestionNumber(prev => prev + 1);
        setIsLoading(false);
    }, []);
    
    const handleSelectOperation = (selectedOperation: Operation) => {
        setOperation(selectedOperation);
        setGameState(GameState.SelectDifficulty);
    };

    const handleSelectDifficulty = (selectedDifficulty: Difficulty) => {
        if (!operation) return;
        setDifficulty(selectedDifficulty);
        setQuestionNumber(0);
        setScore(0);
        setGameState(GameState.Playing);
        fetchNewQuestion(selectedDifficulty, operation);
    };

    const handleAnswerSubmit = () => {
        if (isAnswered) { // "Next Question" logic
            if (questionNumber >= TOTAL_QUESTIONS) {
                setGameState(GameState.GameOver);
            } else {
                if (difficulty && operation) {
                    fetchNewQuestion(difficulty, operation);
                }
            }
        } else { // "Check Answer" logic
            if (!userAnswer.trim()) return;
            const answerIsCorrect = Number(userAnswer) === question?.answer;
            setIsCorrect(answerIsCorrect);
            if (answerIsCorrect) {
                setScore(prev => prev + 10);
                playAudio(CORRECT_ANSWER_SOUND_URL);
            } else {
                playAudio(INCORRECT_ANSWER_SOUND_URL);
            }
            setIsAnswered(true);
        }
    };
    
    const handleRestart = () => {
        setGameState(GameState.SelectOperation);
        setOperation(null);
        setDifficulty(null);
        setQuestion(null);
        setScore(0);
        setQuestionNumber(0);
        setIsCorrect(null);
        setIsAnswered(false);
        setUserAnswer('');
    };

    const handleBack = () => {
        if (gameState === GameState.Playing || gameState === GameState.GameOver) {
            setGameState(GameState.SelectDifficulty);
            setDifficulty(null);
            setQuestion(null);
            setQuestionNumber(0);
            setScore(0);
            setIsCorrect(null);
            setIsAnswered(false);
            setUserAnswer('');
        } else if (gameState === GameState.SelectDifficulty) {
            setGameState(GameState.SelectOperation);
            setOperation(null);
        }
    };

    const BackButton = ({ onClick }: { onClick: () => void }) => (
        <div className="w-full max-w-md">
            <button
                onClick={onClick}
                className="flex items-center text-gray-500 hover:text-rose-600 font-semibold transition duration-200 mb-2"
                aria-label="Go back"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 17l-5-5m0 0l5-5m-5 5h12" />
                </svg>
                Back
            </button>
        </div>
    );
    
    const renderContent = () => {
        switch (gameState) {
            case GameState.SelectOperation:
                return <OperationSelector onSelectOperation={handleSelectOperation} />;

            case GameState.SelectDifficulty:
                return (
                    <div className="w-full max-w-lg flex flex-col items-center space-y-4 animate-fade-in">
                        <BackButton onClick={handleBack} />
                        <DifficultySelector onSelectDifficulty={handleSelectDifficulty} />
                    </div>
                );

            case GameState.Playing:
                if (isLoading) return <LoadingSpinner />;
                if (question) {
                    return (
                        <div className="w-full flex flex-col items-center space-y-6">
                           <BackButton onClick={handleBack} />
                           <Scoreboard score={score} questionNumber={questionNumber} totalQuestions={TOTAL_QUESTIONS} />
                           <QuestionCard 
                                question={question.question}
                                userAnswer={userAnswer}
                                onAnswerChange={setUserAnswer}
                                onSubmit={handleAnswerSubmit}
                                isAnswered={isAnswered}
                                isCorrect={isCorrect}
                                correctAnswer={question.answer}
                           />
                        </div>
                    );
                }
                return null;

            case GameState.GameOver:
                 return (
                    <div className="text-center bg-white p-8 rounded-2xl shadow-xl space-y-6 animate-fade-in">
                        <h2 className="text-4xl font-bold text-rose-700">Great Job!</h2>
                        <p className="text-2xl text-gray-600">Your final score is:</p>
                        <p className="text-6xl font-extrabold text-yellow-500 drop-shadow-lg">{score}</p>
                        <button
                            onClick={handleRestart}
                            className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-8 rounded-lg text-xl shadow-md transform transition duration-200 hover:scale-105"
                        >
                            Play Again
                        </button>
                    </div>
                );
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-pink-100 to-rose-200 flex flex-col items-center p-4">
            <Header />
            <main className="w-full max-w-lg flex flex-col items-center justify-center flex-grow">
                {renderContent()}
            </main>
            <footer className="text-center py-4 text-gray-500 text-sm">
                <p>Powered by AI. Have fun learning!</p>
            </footer>
        </div>
    );
};

export default App;