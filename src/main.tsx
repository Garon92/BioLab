import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { BookmarkProvider } from './components/Bookmarks';
import { focusOnPress } from './lib/focusOnPress';
import '@fontsource-variable/inter';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/reader.css';

focusOnPress();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BookmarkProvider>
      <App />
    </BookmarkProvider>
  </StrictMode>,
);
