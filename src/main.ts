/// <reference types="vite/client" />
import './styles/main.css';
import { NavBar } from './components/NavBar';
import { registerRoutes } from './router/routes';
import { router } from './router/router';

const navBar = new NavBar('#nav-container');
navBar.mount();

registerRoutes();
void router.resolve();
