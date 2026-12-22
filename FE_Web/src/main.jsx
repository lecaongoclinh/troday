import { createRoot } from 'react-dom/client';
import { AppProvider } from './context/AppContext';
import App from './App';
import './styles/components.css';
import './styles/theme.css';
import './styles/react.css';
import './styles/viewings.css';
import './styles/residents.css';
import './styles/contracts.css';

createRoot(document.getElementById('root')).render(<AppProvider><App /></AppProvider>);
