import './index.css';
import {Route, Router} from '@solidjs/router';
import {render} from 'solid-js/web';
import {App} from './App';
import {PrivacyPage} from './components/PrivacyPage';

const root = document.getElementById('root');
if (!root) {
  throw new Error('missing #root element');
}

document.fonts.ready.then(() => {
  render(
    () => (
      <Router>
        <Route path="/privacy" component={PrivacyPage} />
        <Route path="*" component={App} />
      </Router>
    ),
    root,
  );
});
