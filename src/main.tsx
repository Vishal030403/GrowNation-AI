import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AIAssistantProvider } from './context/AIAssistantContext.tsx';
import { GuidedFlowProvider } from './context/GuidedFlowContext.tsx';
import { UserProvider } from './context/UserContext.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GuidedFlowProvider>
      <UserProvider>
        <AIAssistantProvider>
          <App />
        </AIAssistantProvider>
      </UserProvider>
    </GuidedFlowProvider>
  </StrictMode>,
);
