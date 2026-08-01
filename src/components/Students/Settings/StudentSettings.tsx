import React, { useEffect, useState } from 'react';
import { UserCircle, ChevronRight, CheckCircle2, Loader2, Info } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { studentService } from '../../../services/studentService';
import { toast } from 'react-toastify';
import {
  TeacherPageShell,
  TeacherPageHeader,
  TeacherPanel,
  TeacherLoading,
} from '../shared';

const StudentSettings: React.FC = () => {
  const { user, switchAccount } = useAuth();
  const [siblings, setSiblings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.phoneNo) {
      fetchSiblings();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.phoneNo, user?.studentId]);

  const fetchSiblings = async () => {
    try {
      setLoading(true);
      const res = await studentService.getSiblings(user?.phoneNo || '');
      setSiblings(res);
    } catch (error: any) {
      console.error('Error fetching sibling profiles:', error);
      toast.error(error.message || 'Failed to load sibling profiles');
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async (studentId: string, studentName: string) => {
    if (studentId === user?.studentId) return;
    
    try {
      setSwitchingId(studentId);
      const success = await switchAccount(studentId);
      if (success) {
        toast.success(`Switched to ${studentName}'s account successfully!`);
        // Force refresh to reload all context-dependent API states
        window.location.href = '/student-dashboard';
      }
    } catch (error: any) {
      console.error('Failed to switch account:', error);
      toast.error(error.message || 'Failed to switch account. Please try again.');
    } finally {
      setSwitchingId(null);
    }
  };

  if (loading) {
    return <TeacherLoading message="Loading settings..." />;
  }

  return (
    <TeacherPageShell>
      <TeacherPageHeader 
        title="Settings" 
        description="Configure your student profile and switch between linked sibling accounts." 
      />

      {/* Active Profile Summary */}
      <TeacherPanel title="Active Profile" className="relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Profile Avatar */}
          <div className="flex-shrink-0 relative">
            {user?.profilePic ? (
              <img 
                src={user.profilePic} 
                alt={user.name || 'Student'} 
                className="w-20 h-20 rounded-full object-cover border-4 border-indigo-600/10 dark:border-indigo-400/10" 
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center text-3xl font-extrabold shadow-md">
                {(user?.name || 'S').charAt(0).toUpperCase()}
              </div>
            )}
            <span className="absolute bottom-0 right-0 block h-4 w-4 rounded-full ring-2 ring-white dark:ring-slate-900 bg-emerald-400" />
          </div>

          {/* Student Info */}
          <div className="text-center sm:text-left flex-1 min-w-0">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white truncate">
              {user?.name}
            </h2>
            <div className="mt-1 flex flex-wrap justify-center sm:justify-start items-center gap-x-3 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Class {user?.className || '-'}
              </span>
              {user?.rollNo && (
                <>
                  <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                  <span>Roll No: {user.rollNo}</span>
                </>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-400 dark:text-slate-500 truncate">
              {user?.schoolName}
            </p>
          </div>
        </div>
      </TeacherPanel>

      {/* Multi-Account Switching Section */}
      <TeacherPanel title="Switch Account" className="mt-6">
        <div className="mb-6 flex gap-3 p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/30 text-indigo-800 dark:text-indigo-300">
          <Info size={20} className="flex-shrink-0 mt-0.5" />
          <p className="text-sm leading-relaxed">
            Parents sharing contact information can easily switch between sibling profiles registered under the same phone number or email without logging out.
          </p>
        </div>

        {siblings.length <= 1 ? (
          <div className="text-center py-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            <UserCircle size={48} className="mx-auto text-slate-300 dark:text-slate-700 mb-3" />
            <p className="text-slate-500 dark:text-slate-400 font-medium">No other student profiles associated with your phone number/email.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {siblings.map((sibling) => {
              const isCurrent = sibling.studentId === user?.studentId;
              const isSwitching = switchingId === sibling.studentId;

              return (
                <button
                  key={sibling.studentId}
                  disabled={isCurrent || !!switchingId}
                  onClick={() => handleSwitchAccount(sibling.studentId, sibling.studentName)}
                  className={`text-left w-full flex items-center gap-4 p-5 rounded-2xl border transition-all duration-300 group relative
                    ${isCurrent 
                      ? 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-90 cursor-default' 
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 dark:hover:border-indigo-500/40 hover:-translate-y-1 hover:shadow-lg hover:shadow-indigo-500/5 dark:hover:shadow-none'
                    }`}
                >
                  {/* Sibling Avatar */}
                  <div className="flex-shrink-0">
                    {sibling.profilePic ? (
                      <img 
                        src={sibling.profilePic} 
                        alt={sibling.studentName} 
                        className="w-14 h-14 rounded-full object-cover border-2 border-indigo-500/10 group-hover:border-indigo-500 transition-colors"
                      />
                    ) : (
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-xl transition-all duration-300 border-2 border-transparent group-hover:border-indigo-500/20
                        ${isCurrent 
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400' 
                          : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'}`}>
                        {sibling.studentName.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Sibling Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className={`text-base font-bold truncate transition-colors ${isCurrent ? 'text-slate-700 dark:text-slate-300' : 'text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400'}`}>
                        {sibling.studentName}
                      </h3>
                      {isCurrent && (
                        <span className="flex-shrink-0 flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={10} /> Active
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-600 dark:text-slate-400">
                        Class {sibling.className || '-'} {sibling.section ? `| Div: ${sibling.section}` : ''}
                      </span>
                      {sibling.rollNo && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                          <span>Roll No: {sibling.rollNo}</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500 truncate italic">
                      {sibling.schoolName}
                    </p>
                  </div>

                  {/* Switch Action indicator */}
                  {!isCurrent && (
                    <div className={`p-2 rounded-full transition-all duration-300 flex items-center justify-center
                      ${isSwitching 
                        ? 'bg-indigo-500/10 text-indigo-500' 
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 dark:group-hover:bg-indigo-500/10 dark:group-hover:text-indigo-400'}`}>
                      {isSwitching ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </TeacherPanel>
    </TeacherPageShell>
  );
};

export default StudentSettings;
