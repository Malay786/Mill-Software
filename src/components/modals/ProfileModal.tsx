import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Mail, Phone, Shield, Edit, Save, Lock, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import { useChangePasswordMutation, useUpdateProfileMutation, useGetProfileQuery } from "@/store/api";

interface ProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface UserProfile {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface UpdateProfileRequest {
  name?: string;
  email?: string;
  phone?: string;
}

interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
  new_password_confirm: string;
}

export function ProfileModal({ open, onOpenChange }: ProfileModalProps) {
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  const isAdmin = currentUser?.role === 'ADMIN';
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateProfileMutation();
  
  // Use RTK Query hook for profile data
  const { data: profileData, isLoading, error, refetch } = useGetProfileQuery(undefined, {
    skip: !open, // Only fetch when modal is open
    refetchOnMountOrArgChange: true,
  });
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState("profile");
  
  // Profile form state
  const [profileForm, setProfileForm] = useState<UpdateProfileRequest>({
    name: "",
    email: "",
    phone: ""
  });
  
  // Password form state
  const [passwordForm, setPasswordForm] = useState<ChangePasswordRequest>({
    old_password: "",
    new_password: "",
    new_password_confirm: ""
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  // Update profile form when profile data is loaded
  useEffect(() => {
    if (profileData?.data) {
      setProfile(profileData.data);
      setProfileForm({
        name: profileData.data.name,
        email: profileData.data.email,
        phone: profileData.data.phone || ""
      });
    }
  }, [profileData]);

  // Show error if profile fetch fails
  useEffect(() => {
    if (error) {
      show({
        title: "Error",
        description: "Failed to load profile data",
        variant: 'destructive',
      });
    }
  }, [error, show]);

  // Update profile
  const handleUpdateProfile = async () => {
    if (!profile?.user_id) {
      show({
        title: "Error",
        description: "User profile not loaded",
        variant: 'destructive',
      });
      return;
    }

    try {
      const result = await updateProfile({
        userId: profile.user_id,
        data: profileForm
      }).unwrap();

      setProfile(result.data);
      show({
        title: "Success",
        description: "Profile updated successfully",
        variant: 'success',
      });
    } catch (error: any) {
      console.log('Profile update error:', error); // Debug log

      // Extract backend errors into a readable string
      const data = error?.data;
      let description = 'Failed to update profile. Please try again.';

      if (data) {
        // Check for Django REST framework validation errors (direct field errors)
        if (typeof data === 'object' && !data.detail && !data.message) {
          try {
            // Handle field errors like { "email": ["error msg"], "phone": ["error msg"] }
            const parts: string[] = [];
            Object.entries(data).forEach(([key, val]) => {
              if (Array.isArray(val)) {
                const msgs = val.join(', ');
                parts.push(`${key}: ${msgs}`);
              } else if (typeof val === 'string') {
                parts.push(`${key}: ${val}`);
              }
            });
            if (parts.length > 0) {
              description = parts.join(' | ');
            }
          } catch (e) {
            console.error('Error parsing field errors:', e);
          }
        } else if (typeof data.detail === 'string') {
          description = data.detail;
        } else if (typeof data.message === 'string') {
          description = data.message;
        } else if (typeof data.error === 'string') {
          description = data.error;
        }
      } else if (error?.message) {
        description = error.message;
      }

      show({
        title: "Error",
        description,
        variant: 'destructive',
      });
    }
  };

  // Change password
  const handleChangePassword = async () => {
    if (passwordForm.new_password !== passwordForm.new_password_confirm) {
      show({
        title: "Error",
        description: "New passwords do not match",
        variant: 'destructive',
      });
      return;
    }

    if (!profile?.user_id) {
      show({
        title: "Error",
        description: "User profile not loaded",
        variant: 'destructive',
      });
      return;
    }

    try {
      await changePassword({
        userId: profile.user_id,
        data: {
          old_password: passwordForm.old_password,
          new_password: passwordForm.new_password,
          new_password_confirm: passwordForm.new_password_confirm,
        }
      }).unwrap();

      show({
        title: "Success",
        description: "Password changed successfully",
        variant: 'success',
      });
      
      setPasswordForm({
        old_password: "",
        new_password: "",
        new_password_confirm: ""
      });
    } catch (error: any) {
      console.log('Change password error:', error); // Debug log

      // Extract backend errors into a readable string
      const data = error?.data;
      let description = 'Failed to change password. Please try again.';

      if (data) {
        // Check for Django REST framework validation errors (direct field errors)
        if (typeof data === 'object' && !data.detail && !data.message) {
          try {
            // Handle field errors like { "old_password": ["error msg"], "new_password": ["error msg"] }
            const parts: string[] = [];
            Object.entries(data).forEach(([key, val]) => {
              if (Array.isArray(val)) {
                const msgs = val.join(', ');
                parts.push(`${key}: ${msgs}`);
              } else if (typeof val === 'string') {
                parts.push(`${key}: ${val}`);
              }
            });
            if (parts.length > 0) {
              description = parts.join(' | ');
            }
          } catch (e) {
            console.error('Error parsing field errors:', e);
          }
        } else if (typeof data.detail === 'string') {
          description = data.detail;
        } else if (typeof data.message === 'string') {
          description = data.message;
        } else if (typeof data.error === 'string') {
          description = data.error;
        }
      } else if (error?.message) {
        description = error.message;
      }

      show({
        title: "Error",
        description,
        variant: 'destructive',
      });
    }
  };

  // Refetch profile data when modal opens
  useEffect(() => {
    if (open) {
      refetch();
    }
  }, [open, refetch]);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleDisplayName = (role: string) => {
    const roleMap: Record<string, string> = {
      'ADMIN': 'Administrator',
      'SUPERVISOR': 'Supervisor',
      'WEIGHT_OPERATOR': 'Weight Operator',
      'BROKER': 'Broker',
      'DATA_ENTRY': 'Data Entry'
    };
    return roleMap[role] || role;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Profile Settings
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : profile ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className={`grid w-full ${isAdmin ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <TabsTrigger value="profile">Profile</TabsTrigger>
              {isAdmin && <TabsTrigger value="password">Change Password</TabsTrigger>}
            </TabsList>

            <TabsContent value="profile" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Profile Information
                  </CardTitle>
                  <CardDescription>
                    Update your personal information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Profile Picture */}
                  <div className="flex items-center gap-4">
                    <Avatar className="h-16 w-16">
                      <AvatarImage src="/avatars/01.png" alt={profile.name} />
                      <AvatarFallback className="text-lg">
                        {getInitials(profile.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="text-lg font-semibold">{profile.name}</h3>
                      <p className="text-sm text-muted-foreground">{profile.email}</p>
                      <Badge variant={profile.is_active ? "default" : "secondary"}>
                        {profile.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>

                  {/* Role Information */}
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    <Shield className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Role:</span>
                    <Badge variant="outline">{getRoleDisplayName(profile.role)}</Badge>
                  </div>

                  {/* Form Fields */}
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        value={profileForm.name}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Enter your full name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        value={profileForm.email}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="Enter your email"
                      />
                    </div>

                    <div>
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="Enter your phone number"
                      />
                    </div>
                  </div>

                  {isAdmin && (
                    <Button 
                      onClick={handleUpdateProfile}
                      disabled={isUpdating}
                      className="w-full"
                    >
                      {isUpdating ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Update Profile
                        </>
                      )}
                    </Button>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {isAdmin && (
              <TabsContent value="password" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      Change Password
                    </CardTitle>
                    <CardDescription>
                      Update your password to keep your account secure
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                                              <div>
                              <Label htmlFor="old-password">Current Password</Label>
                              <div className="relative">
                                <Input
                                  id="old-password"
                                  type={showPasswords.current ? "text" : "password"}
                                  value={passwordForm.old_password}
                                  onChange={(e) => setPasswordForm(prev => ({ ...prev, old_password: e.target.value }))}
                                  placeholder="Enter current password"
                                />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowPasswords(prev => ({ ...prev, current: !prev.current }))}
                        >
                          {showPasswords.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="new-password">New Password</Label>
                      <div className="relative">
                        <Input
                          id="new-password"
                          type={showPasswords.new ? "text" : "password"}
                          value={passwordForm.new_password}
                          onChange={(e) => setPasswordForm(prev => ({ ...prev, new_password: e.target.value }))}
                          placeholder="Enter new password"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowPasswords(prev => ({ ...prev, new: !prev.new }))}
                        >
                          {showPasswords.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>

                                              <div>
                              <Label htmlFor="confirm-password">Confirm New Password</Label>
                              <div className="relative">
                                <Input
                                  id="confirm-password"
                                  type={showPasswords.confirm ? "text" : "password"}
                                  value={passwordForm.new_password_confirm}
                                  onChange={(e) => setPasswordForm(prev => ({ ...prev, new_password_confirm: e.target.value }))}
                                  placeholder="Confirm new password"
                                />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                        >
                          {showPasswords.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>

                    <Button 
                      onClick={handleChangePassword}
                      disabled={isChangingPassword}
                      className="w-full"
                    >
                      {isChangingPassword ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                          Changing Password...
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4 mr-2" />
                          Change Password
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>
            )}
          </Tabs>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            Failed to load profile data
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
