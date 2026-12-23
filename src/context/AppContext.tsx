import React, { createContext, useContext, useState, ReactNode } from 'react';
import { AppState, TopicId } from '../types';
import { roadmap } from '../data/roadmap';

interface AppContextType extends AppState {
  setCurrentTopic: (id: TopicId) => void;
  markCompleted: (id: TopicId) => void;
  toggleTeacherMode: () => void;
  toggleRevealAnswers: () => void;
  togglePointerMode: () => void;
  toggleDrawMode: () => void;
  completeChapter: () => void;
  nextTopic: () => void;
  prevTopic: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentTopicId, setCurrentTopicId] = useState<TopicId>('page-1');
  const [completedTopics, setCompletedTopics] = useState<TopicId[]>([]);
  const [isTeacherMode, setIsTeacherMode] = useState(true);
  const [revealAnswers, setRevealAnswers] = useState(false);
  const [isPointerMode, setIsPointerMode] = useState(false);
  const [isDrawMode, setIsDrawMode] = useState(false);
  const [isChapterCompleted, setIsChapterCompleted] = useState(false);

  const setCurrentTopic = (id: TopicId) => {
    setCurrentTopicId(id);
    setRevealAnswers(false);
    setIsChapterCompleted(false);
  };

  const markCompleted = (id: TopicId) => {
    setCompletedTopics((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const completeChapter = () => {
    markCompleted(currentTopicId);
    setIsChapterCompleted(true);
  };

  const nextTopic = () => {
    const currentIndex = roadmap.findIndex((t) => t.id === currentTopicId);
    if (currentIndex < roadmap.length - 1) {
      markCompleted(currentTopicId);
      setCurrentTopicId(roadmap[currentIndex + 1].id);
      setRevealAnswers(false);
      setIsChapterCompleted(false);
    }
  };

  const prevTopic = () => {
    if (isChapterCompleted) {
      setIsChapterCompleted(false);
      return;
    }
    const currentIndex = roadmap.findIndex((t) => t.id === currentTopicId);
    if (currentIndex > 0) {
      setCurrentTopicId(roadmap[currentIndex - 1].id);
      setRevealAnswers(false);
      setIsChapterCompleted(false);
    }
  };

  const toggleTeacherMode = () => setIsTeacherMode((prev) => !prev);
  const toggleRevealAnswers = () => setRevealAnswers((prev) => !prev);
  const togglePointerMode = () => setIsPointerMode((prev) => !prev);
  const toggleDrawMode = () => setIsDrawMode((prev) => !prev);

  return (
    <AppContext.Provider
      value={{
        currentTopicId,
        completedTopics,
        isTeacherMode,
        revealAnswers,
        isPointerMode,
        isDrawMode,
        isChapterCompleted,
        setCurrentTopic,
        markCompleted,
        toggleTeacherMode,
        toggleRevealAnswers,
        togglePointerMode,
        toggleDrawMode,
        completeChapter,
        nextTopic,
        prevTopic,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
