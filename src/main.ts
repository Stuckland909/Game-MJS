import './game/ui/styles.css';
import { startApp } from './game/ui/app';

const root = document.getElementById('app');
if (root) startApp(root);
