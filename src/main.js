/**
 * SAMARESH.DAG — Portfolio Application Entry Point
 */
import { bootPortfolio } from './engine/portfolioEngine.js';

if (document.readyState === 'complete') {
  bootPortfolio();
} else {
  window.addEventListener('load', bootPortfolio);
}
