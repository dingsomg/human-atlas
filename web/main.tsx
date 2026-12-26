import {createRoot} from 'react-dom/client';
import Home from '../app/page';
// Order matters: the studio layer refines the base styles.
import '../app/globals.css';
import '../app/viewport-pro.css';
createRoot(document.getElementById('root')!).render(<Home/>);
