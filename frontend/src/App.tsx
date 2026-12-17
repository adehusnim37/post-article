import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AddNewPage } from './pages/AddNewPage';
import { AllPostsPage } from './pages/AllPostsPage';
import { EditArticlePage } from './pages/EditArticlePage';
import { PreviewPage } from './pages/PreviewPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AllPostsPage />} />
        <Route path="/new" element={<AddNewPage />} />
        <Route path="/edit/:id" element={<EditArticlePage />} />
        <Route path="/preview" element={<PreviewPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
