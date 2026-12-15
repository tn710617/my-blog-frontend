import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import reportWebVitals from './reportWebVitals';
import {BrowserRouter} from "react-router";
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {ReactQueryDevtools} from "@tanstack/react-query-devtools";
import SetLocale from "./Components/SetLocale";
import {startGoogleAnalytics} from "./googleAnalytics";
import {registerServiceWorker} from "./serviceWorker/register";

startGoogleAnalytics(import.meta.env.VITE_GA_ID);
registerServiceWorker();

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: false
        }
    }
})

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
    <React.StrictMode>
        <QueryClientProvider client={queryClient}>
            <BrowserRouter 
                basename={import.meta.env.VITE_PUBLIC_URL || import.meta.env.PUBLIC_URL || '/'}
                future={{
                    v7_startTransition: true,
                    v7_relativeSplatPath: true,
                    v7_fetcherPersist: true,
                    v7_normalizeFormMethod: true,
                    v7_partialHydration: true,
                    v7_skipActionErrorRevalidation: true,
                }}
            >
                <SetLocale>
                    <App/>
                </SetLocale>
                {import.meta.env.DEV && ((import.meta.env.VITE_ENABLE_RQ_DEVTOOLS ?? 'true') !== 'false') ? (
                    <ReactQueryDevtools initialIsOpen={false} />
                ) : null}
            </BrowserRouter>
        </QueryClientProvider>
    </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
