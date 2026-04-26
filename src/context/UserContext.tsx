import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getUserById } from '@/src/lib/aiClient';

export type UserProfileData = {
  name: string;
  role: string;
  experience: number;
  location: string;
  narrative: string;
  skills: string[];
};

type UserContextValue = {
  userId: string;
  setUserId: (id: string) => void;
  userData: UserProfileData;
  setUserData: (data: Partial<UserProfileData>) => void;
  getUserData: () => UserProfileData;
  isProfileComplete: boolean;
};

const defaultUserData: UserProfileData = {
  name: '',
  role: '',
  experience: 0,
  location: '',
  narrative: '',
  skills: [],
};

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [userId, setUserIdState] = useState<string>('');
  const [userData, setUserDataState] = useState<UserProfileData>(defaultUserData);

  useEffect(() => {
    if (!userId) return;
    void getUserById(userId)
      .then((user) => {
        setUserDataState((current) => ({
          ...current,
          name: user.name,
          role: user.profession,
          experience: user.experience_years,
          location: user.location,
          skills: Object.keys(user.skills ?? {}),
        }));
      })
      .catch(() => {
        // Keep existing in-memory values when backend fetch fails.
      });
  }, [userId]);

  const setUserData = (data: Partial<UserProfileData>) => {
    setUserDataState((current) => ({
      ...current,
      ...data,
      skills: Array.isArray(data.skills) ? data.skills : current.skills,
    }));
  };

  const getUserData = () => userData;

  const isProfileComplete = Boolean(userData.name.trim() && userData.role.trim() && userData.experience > 0);

  const value = useMemo<UserContextValue>(
    () => ({
      userData,
      userId,
      setUserId: setUserIdState,
      setUserData,
      getUserData,
      isProfileComplete,
    }),
    [userData, isProfileComplete, userId],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUserContext() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUserContext must be used within UserProvider');
  }
  return context;
}

