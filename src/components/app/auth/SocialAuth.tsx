// SocialAuth.tsx
import { Button, Space, message } from "antd";
import {
  FacebookFilled,
  GithubOutlined,
  GoogleOutlined,
} from "@ant-design/icons";
import { useState, useEffect } from "react";

export const SocialAuth = () => {
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    // Listen for messages from the popup window
    const handleMessage = (event: MessageEvent) => {
      // Verify the origin for security
      if (event.origin !== window.location.origin) {
        console.log('Origin mismatch:', event.origin, window.location.origin);
        return;
      }

      console.log('Received message:', event.data);

      if (event.data.type === "SOCIAL_AUTH_SUCCESS") {
        const { token, user } = event.data;

        // Store the token
        localStorage.setItem("authToken", token);
        localStorage.setItem("user", JSON.stringify(user));

        message.success("Login successful!");
        setLoading(null);

        // Redirect to dashboard
        window.location.href = "/";
      } else if (event.data.type === "SOCIAL_AUTH_ERROR") {
        message.error(event.data.error || "Authentication failed");
        setLoading(null);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const handleSocialLogin = async (provider: string) => {
    setLoading(provider);
    
    try {
      const response = await fetch(
        `http://localhost:8000/api/auth/social/${provider}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
        }
      );

      const result = await response.json();

      if (!result.success || !result.data?.url) {
        message.error("Failed to get authentication URL");
        setLoading(null);
        return;
      }

      const width = 600;
      const height = 700;
      const left = (window.innerWidth - width) / 2;
      const top = (window.innerHeight - height) / 2;

      // Open OAuth flow in popup
      const popup = window.open(
        result.data.url,
        "OAuth Login",
        `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,location=no,status=no`
      );

      // Check if popup was blocked
      if (!popup) {
        message.error("Popup was blocked. Please allow popups for this site.");
        setLoading(null);
        return;
      }

      // Poll to check if the popup is closed without successful auth
      const pollTimer = setInterval(() => {
        if (popup.closed) {
          clearInterval(pollTimer);
          // Only clear loading if we haven't received a success message
          setTimeout(() => {
            if (loading === provider) {
              setLoading(null);
            }
          }, 500);
        }
      }, 500);
    } catch (error) {
      console.error('Social login error:', error);
      message.error('An error occurred');
      setLoading(null);
    }
  };

  const providers = [
    { name: "google", icon: <GoogleOutlined />, color: "#db4437" },
    { name: "facebook", icon: <FacebookFilled />, color: "#3b5998" },
    { name: "github", icon: <GithubOutlined />, color: "#333" },
  ];

  return (
    <div
      style={{
        maxWidth: "100%",
        margin: "0 auto",
        textAlign: "center",
        padding: "20px",
      }}
    >
      <h2>Continue with:</h2>
      <Space direction="horizontal" style={{ width: "100%" }}>
        {providers.map((provider) => (
          <Button
            key={provider.name}
            type="primary"
            icon={provider.icon}
            size="large"
            loading={loading === provider.name}
            onClick={() => handleSocialLogin(provider.name)}
            style={{
              marginBottom: "6px",
              backgroundColor: provider.color,
              borderColor: provider.color,
            }}
          >
            {provider.name.charAt(0).toUpperCase() + provider.name.slice(1)}
          </Button>
        ))}
      </Space>
    </div>
  );
};