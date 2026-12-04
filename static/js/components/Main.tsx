import { lazy, Suspense, useEffect } from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";

import { Notifications } from "baselayer/components/Notifications";
import WebSocket from "baselayer/components/WebSocket";

import "../../css/main.css";

import * as Action from "../actions";
import { setupMessageHandlers } from "../customMessageHandler";
import { locate, type Page, STRUCTURE_SEGMENT } from "../pages";
import { store } from "../store";

import Examples from "./Examples";
import PoweredByBaselayer from "./PoweredByBaselayer";
import Profile from "./Profile";

// 3Dmol.js is large, so it is fetched as its own chunk, only on its page.
const StructureViewer = lazy(() => import("./StructureViewer"));

const messageHandler = setupMessageHandlers(store);

function PageLinks({ base, page }: { base: string; page: Page }) {
  return (
    <nav className="app-nav">
      <a aria-current={page === "examples" ? "page" : undefined} href={base}>
        Examples
      </a>
      <a
        aria-current={page === "structure" ? "page" : undefined}
        href={`${base}${STRUCTURE_SEGMENT}`}
      >
        Protein structure
      </a>
    </nav>
  );
}

interface MainContentProps {
  /** Host and base path of the app, e.g. "localhost:5000/". */
  root: string;
  /** Base path of the app, e.g. "/". */
  base: string;
  page: Page;
}

function MainContent({ root, base, page }: MainContentProps) {
  useEffect(() => {
    store.dispatch(Action.hydrate());
  }, []);

  return (
    <>
      <header className="app-header">
        <h1>CXT Discovery: Protein Explorer Application</h1>
        <PageLinks base={base} page={page} />
        <div className="app-status">
          <div>
            WebSocket
            <WebSocket
              auth_url={`${window.location.protocol}//${root}baselayer/socket_auth_token`}
              dispatch={store.dispatch}
              messageHandler={messageHandler}
              url={`${
                window.location.protocol === "https:" ? "wss" : "ws"
              }://${root}websocket`}
            />
          </div>
          <Profile />
        </div>
      </header>

      <Notifications />

      <main>
        {page === "structure" ? (
          <Suspense
            fallback={<section className="card">Loading the viewer…</section>}
          >
            <StructureViewer />
          </Suspense>
        ) : (
          <Examples />
        )}
      </main>

      <footer className="app-footer">
        <PoweredByBaselayer />
      </footer>
    </>
  );
}

const container = document.getElementById("content");
if (!container) {
  throw new Error('static/index.html has no element with id "content"');
}
const { base, page } = locate(window.location.pathname);
const content = ReactDOM.createRoot(container);
content.render(
  <Provider store={store}>
    <MainContent base={base} page={page} root={window.location.host + base} />
  </Provider>,
);
