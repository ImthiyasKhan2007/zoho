import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Teams from "./pages/Teams";
import Invitations from "./pages/Invitations";
import { TeamProvider } from "./context/TeamContext";
import Logs from "./pages/Logs";
import PublicStatus from "./pages/PublicStatus";
import SyntheticTransactions from "./pages/SyntheticTransactions";
import SyntheticTransactionDetails from "./pages/SyntheticTransactionDetails";
import CreateSyntheticTransaction from "./pages/CreateSyntheticTransaction";
import Monitors from "./pages/Monitors";
import Servers from "./pages/Servers";
import Incidents from "./pages/Incidents";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import MonitorDetail from "./pages/MonitorDetail";

function ProtectedRoute({ children }) {
    const token = localStorage.getItem("token");
    if (!token) {
        return <Navigate to="/login" replace />;
    }
    return children;
}

function App() {
    return (
        <BrowserRouter>
            <TeamProvider>
                <Routes>
                    {/* DEFAULT */}
                    <Route path="/" element={<Navigate to="/login" replace />} />

                    {/* PUBLIC AUTH */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* PUBLIC STATUS PAGE */}
                    <Route path="/status/:userId" element={<PublicStatus />} />

                    {/* PROTECTED APP ROUTES */}
                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/monitors"
                        element={
                            <ProtectedRoute>
                                <Monitors />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/monitors/:id"
                        element={
                            <ProtectedRoute>
                                <MonitorDetail />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/synthetic-transactions"
                        element={
                            <ProtectedRoute>
                                <SyntheticTransactions />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/synthetic-transactions/create"
                        element={
                            <ProtectedRoute>
                                <CreateSyntheticTransaction />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/synthetic-transactions/:id"
                        element={
                            <ProtectedRoute>
                                <SyntheticTransactionDetails />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/servers"
                        element={
                            <ProtectedRoute>
                                <Servers />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/incidents"
                        element={
                            <ProtectedRoute>
                                <Incidents />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/reports"
                        element={
                            <ProtectedRoute>
                                <Reports />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/logs"
                        element={
                            <ProtectedRoute>
                                <Logs />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/teams"
                        element={
                            <ProtectedRoute>
                                <Teams />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/invitations"
                        element={
                            <ProtectedRoute>
                                <Invitations />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/settings"
                        element={
                            <ProtectedRoute>
                                <Settings />
                            </ProtectedRoute>
                        }
                    />

                    {/* UNKNOWN URL */}
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
            </TeamProvider>
        </BrowserRouter>
    );
}

export default App;
