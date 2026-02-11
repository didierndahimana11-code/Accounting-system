import * as React from "react";
import { useLocation } from "wouter";

export default function HomeRedirect() {
  const [, setLocation] = useLocation();
  React.useEffect(() => {
    setLocation("/dashboard");
  }, [setLocation]);
  return null;
}
