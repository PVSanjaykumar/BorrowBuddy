
import { useEffect } from "react";
import { connectSocket, disconnectSocket } from "../services/socket";
import { useAuth } from "../hooks/useAuth";

function SocketProvider({ children }) {
  const { user } = useAuth();

  useEffect(() => {
    if (!user || !sessionStorage.getItem("token")) {
      disconnectSocket();
      return;
    }

    try {
      connectSocket();
    } catch (error) {
      console.error("Socket connection failed:", error.message);
    }

    return () => {
      disconnectSocket();
    };
  }, [user?._id, user?.id]);

  return children;
}

export default SocketProvider;
