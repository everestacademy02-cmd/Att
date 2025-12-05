import React, { useState, useEffect } from 'react';
import { ShieldCheck, LogOut as LogOutIcon } from 'lucide-react';
import { AttendanceRecord, User } from './types';
import { LoginScreen } from './components/LoginScreen';
import { StaffDashboard } from './components/StaffDashboard';
import { AdminDashboard } from './components/AdminDashboard';

// Initial Mock Data
const INITIAL_USERS: User[] = [
  { id: '1', username: 'admin', password: 'admin', name: 'Administrator', role: 'ADMIN', dailySalary: 0, status: 'APPROVED' },
  { id: '2', username: 'staff', password: 'staff', name: 'Alex Chen', role: 'STAFF', dailySalary: 500, status: 'APPROVED' }
];

const INITIAL_RECORDS: AttendanceRecord[] = [
  {
    id: 'mock-1',
    staffName: 'Sarah Jones',
    timestamp: new Date(Date.now() - 3600000), // 1 hour ago
    photoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
    type: 'CLOCK_IN',
    aiGreeting: "Welcome Sarah! Your smile brightens the office today.",
    isSyncing: false,
    location: { latitude: 27.5530, longitude: 76.6346 },
    address: "Alwar, Rajasthan, India"
  }
];

const App: React.FC = () => {
  // Initialize User
  const [user, setUser] = useState<User | null>(null);

  // Initialize Users with persistence and ensure backwards compatibility for 'status'
  const [users, setUsers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem('staffsnap_users');
      if (saved) {
        const parsedUsers: User[] = JSON.parse(saved);
        // Migrate old data: if status is missing, assume APPROVED
        return parsedUsers.map(u => ({ ...u, status: u.status || 'APPROVED' }));
      }
      return INITIAL_USERS;
    } catch (e) {
      console.error("Failed to load users from storage", e);
      return INITIAL_USERS;
    }
  });

  // Initialize Records with persistence
  const [records, setRecords] = useState<AttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem('staffsnap_records');
      if (saved) {
        // Need to revive Date objects from strings
        return JSON.parse(saved, (key, value) => {
          if (key === 'timestamp') return new Date(value);
          return value;
        });
      }
      return INITIAL_RECORDS;
    } catch (e) {
      console.error("Failed to load records from storage", e);
      return INITIAL_RECORDS;
    }
  });

  // Persist changes to localStorage
  useEffect(() => {
    localStorage.setItem('staffsnap_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('staffsnap_records', JSON.stringify(records));
  }, [records]);

  // Handle URL-based Setup (for syncing credentials via link)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const setupData = params.get('setup');
    if (setupData) {
        try {
            const decoded = atob(setupData);
            const credentials = JSON.parse(decoded);
            
            // Check if user exists locally, if not, add them loosely
            // Note: In a real app, this is insecure. Here it's for convenience in serverless env.
            setUsers(prev => {
                const exists = prev.find(u => u.username === credentials.u);
                if (!exists) {
                    const newUser: User = {
                        id: credentials.id || Date.now().toString(),
                        username: credentials.u,
                        password: credentials.p,
                        name: credentials.n,
                        role: 'STAFF',
                        dailySalary: credentials.s || 1,
                        status: 'APPROVED' // Link shared by admin implies approval
                    };
                    return [...prev, newUser];
                }
                return prev;
            });
            
            // Clean URL
            window.history.replaceState({}, document.title, "/");
            alert(`Setup complete for ${credentials.n}. You can now login.`);
        } catch (e) {
            console.error("Invalid setup link");
        }
    }
  }, []);

  const handleLogin = (loggedInUser: User) => {
    if (loggedInUser.status === 'PENDING') {
        alert("Your account is pending approval from the Administrator. Please wait.");
        return;
    }
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    setUser(null);
  };

  const handleRegisterUser = (newUser: User) => {
    setUsers(prev => [...prev, newUser]);
  };

  const handleUpdateUser = (updatedUser: User) => {
    setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
  };
  
  const handleDeleteUser = (userId: string) => {
    setUsers(prev => prev.filter(u => u.id !== userId));
  };

  // Centralized record management
  const handleUpdateRecord = (record: AttendanceRecord) => {
    setRecords(prev => {
      const exists = prev.find(r => r.id === record.id);
      if (exists) {
        return prev.map(r => r.id === record.id ? record : r);
      }
      return [record, ...prev];
    });
  };

  // Import Data Logic (Sync between devices)
  const handleImportData = (jsonData: any) => {
    try {
      let usersImported = 0;
      let recordsImported = 0;

      // Merge Users
      if (jsonData.users && Array.isArray(jsonData.users)) {
        setUsers(prev => {
          const newUsers = [...prev];
          jsonData.users.forEach((u: User) => {
            // Update if exists, add if new
            const index = newUsers.findIndex(existing => existing.id === u.id || existing.username === u.username);
            if (index >= 0) {
                // Preserve local password if importing same user, unless strictly needed
                newUsers[index] = { ...newUsers[index], ...u, status: u.status || 'APPROVED' };
            } else {
                newUsers.push({ ...u, status: u.status || 'APPROVED' });
                usersImported++;
            }
          });
          return newUsers;
        });
      }

      // Merge Records
      if (jsonData.records && Array.isArray(jsonData.records)) {
        setRecords(prev => {
          const newRecords = [...prev];
          jsonData.records.forEach((r: any) => {
             // Rehydrate date
             const record = { ...r, timestamp: new Date(r.timestamp) };
             if (!newRecords.find(existing => existing.id === record.id)) {
               newRecords.push(record);
               recordsImported++;
             }
          });
          return newRecords;
        });
      }
      
      alert(`Sync Complete!\nUpdated/Added Users: ${usersImported}\nNew Records: ${recordsImported}`);
    } catch (e) {
      console.error("Import failed", e);
      alert('Invalid data file. Please check the format.');
    }
  };

  // If not logged in, show login screen
  if (!user) {
    return (
      <LoginScreen 
        users={users}
        onLogin={handleLogin} 
        onRegister={handleRegisterUser}
        onImportData={handleImportData}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-2">
              <div className={`p-2 rounded-lg ${user.role === 'ADMIN' ? 'bg-purple-600' : 'bg-indigo-600'}`}>
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <span className={`text-xl font-bold bg-clip-text text-transparent ${user.role === 'ADMIN' ? 'bg-gradient-to-r from-purple-600 to-pink-600' : 'bg-gradient-to-r from-indigo-600 to-blue-600'}`}>
                {user.role === 'ADMIN' ? 'StaffSnap Admin' : 'StaffSnap'}
              </span>
            </div>
            <div className="flex items-center gap-4">
               <div className="hidden sm:flex flex-col items-end mr-2">
                  <span className="text-sm font-semibold text-slate-700">{user.name}</span>
                  <span className="text-xs text-slate-500 capitalize">{user.role.toLowerCase()}</span>
               </div>
               <button 
                 onClick={handleLogout}
                 className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors"
                 title="Logout"
               >
                  <LogOutIcon className="w-5 h-5" />
               </button>
            </div>
          </div>
        </div>
      </nav>

      <main>
        {user.role === 'ADMIN' ? (
          <AdminDashboard 
            records={records} 
            users={users}
            onAddStaff={handleRegisterUser}
            onUpdateStaff={handleUpdateUser}
            onDeleteStaff={handleDeleteUser}
            onImportData={handleImportData}
          />
        ) : (
          <StaffDashboard 
            currentUser={user} 
            records={records} 
            users={users}
            onAddRecord={handleUpdateRecord} 
            onLogout={handleLogout}
          />
        )}
      </main>
    </div>
  );
};

export default App;