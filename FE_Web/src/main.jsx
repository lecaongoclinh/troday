import { createRoot } from 'react-dom/client';
import { AppProvider } from './context/AppContext';
import App from './App';
import { installFormInputs } from './data/formInputs';
import './styles/components.css';
import './styles/theme.css';
import './styles/react.css';
import './styles/viewings.css';
import './styles/residents.css';
import './styles/contracts.css';

const root = document.getElementById('root');
installFormInputs(root);
createRoot(root).render(<AppProvider><App /></AppProvider>);
