import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus, Mail, Phone, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

export default function Signup() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isAuthenticated, loading } = useAuth();

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated && user && !loading) {
      console.log('User already logged in, redirecting to home');
      navigate("/");
    }
  }, [isAuthenticated, user, loading, navigate]);

  // Show loading while checking auth state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl text-center">Request Account Access</CardTitle>
          <CardDescription className="text-center">
            Contact your system administrator to create your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <Shield className="h-16 w-16 mx-auto text-amber-500 mb-4" />
            <p className="text-sm text-muted-foreground mb-6">
              User account creation is restricted to system administrators only. 
              Please contact your administrator to request account access.
            </p>
          </div>

          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-blue-900 mb-2">Contact Information</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center text-blue-800">
                  <Mail className="h-4 w-4 mr-2" />
                  <span>admin@agrarollers.com</span>
                </div>
                <div className="flex items-center text-blue-800">
                  <Phone className="h-4 w-4 mr-2" />
                  <span>+91-XXXXXXXXXX</span>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
              <h3 className="font-semibold text-amber-900 mb-2">Required Information</h3>
              <div className="text-sm text-amber-800 space-y-1">
                <p>• Full Name</p>
                <p>• Email Address</p>
                <p>• Phone Number</p>
                <p>• Desired Role</p>
                <p>• Reason for Access</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Button className="w-full" asChild>
              <a href="mailto:admin@agrarollers.com?subject=Account Access Request">
                <Mail className="h-4 w-4 mr-2" />
                Send Email Request
              </a>
            </Button>
            
            <Button variant="outline" className="w-full" asChild>
              <a href="tel:+91-XXXXXXXXXX">
                <Phone className="h-4 w-4 mr-2" />
                Call Administrator
              </a>
            </Button>
          </div>

          <div className="text-center text-sm">
            Already have an account?{" "}
            <Link to="/login" className="text-primary hover:underline">
              Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 