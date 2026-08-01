import { API_CONFIG } from '../config/api';
import { ApiResponse } from '../models';
import { apiHelper } from '../utils/apiHelper';
import { getSessionMeta } from '../utils/deviceInfo';

// Extended LoginResponse interface for student login
interface ExtendedLoginResponse {
  success: boolean;
  message: string;
  user: {
    studentId?: string;
    teacherId?: string;
    role: string;
    schoolId: string;
    schoolName: string;
    phoneNo: string;
    email: string;
    name?: string;
    profilePic?: string;
    admissionYear?: string;
    rollNo?: string;
    classId?: string;
    className?: string;
    currentAcademicYear: string;
    createdAt?: any;
    updatedAt?: any;
  };
  schoolDetails?: {
    schoolName: string;
    logo: string;
    type: string;
    address: {
      line1: string;
      city: string;
      state: string;
      pincode: string;
    };
    city: string;
    state: string;
    pincode: string;
    phoneNo: string;
    currentAcademicYear: string;
  };
  classDetails?: {
    className: string;
    section: string;
  };
  classTeacher?: string;
  timestamp: string;
}

// Local storage keys
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';
const SESSION_ID_KEY = 'auth_session_id';
const DEVICE_ID_KEY = 'teachove_device_id';
const TEACHER_ID_KEY = 'teacher_id';
const SCHOOL_DETAILS_KEY = 'school_details';
const CLASS_DETAILS_KEY = 'class_details';
const CLASS_TEACHER_KEY = 'class_teacher';

// Auth Service Class
class AuthService {
  private baseURL: string;

  constructor() {
    this.baseURL = API_CONFIG.BASE_URL;
  }

  // Get auth token from localStorage
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  // Set auth token to localStorage
  setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }

  // Remove auth token from localStorage
  removeToken(): void {
    localStorage.removeItem(TOKEN_KEY);
  }

  getSessionId(): string | null {
    return localStorage.getItem(SESSION_ID_KEY);
  }

  setSessionId(sessionId: string): void {
    localStorage.setItem(SESSION_ID_KEY, sessionId);
  }

  removeSessionId(): void {
    localStorage.removeItem(SESSION_ID_KEY);
  }

  // Get user data from localStorage
  getUser(): any | null {
    const userStr = localStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  }

  // Set user data to localStorage
  setUser(user: any): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  // Remove user data from localStorage
  removeUser(): void {
    localStorage.removeItem(USER_KEY);
  }

  // Get teacher ID from localStorage
  getTeacherId(): string | null {
    return localStorage.getItem(TEACHER_ID_KEY);
  }

  // Set teacher ID to localStorage
  setTeacherId(teacherId: string): void {
    localStorage.setItem(TEACHER_ID_KEY, teacherId);
  }

  // Remove teacher ID from localStorage
  removeTeacherId(): void {
    localStorage.removeItem(TEACHER_ID_KEY);
  }

  // Get school details from localStorage
  getSchoolDetails(): any | null {
    const schoolStr = localStorage.getItem(SCHOOL_DETAILS_KEY);
    return schoolStr ? JSON.parse(schoolStr) : null;
  }

  // Set school details to localStorage
  setSchoolDetails(schoolDetails: any): void {
    localStorage.setItem(SCHOOL_DETAILS_KEY, JSON.stringify(schoolDetails));
  }

  // Remove school details from localStorage
  removeSchoolDetails(): void {
    localStorage.removeItem(SCHOOL_DETAILS_KEY);
  }

  // Get class details from localStorage
  getClassDetails(): any | null {
    const classStr = localStorage.getItem(CLASS_DETAILS_KEY);
    return classStr ? JSON.parse(classStr) : null;
  }

  // Set class details to localStorage
  setClassDetails(classDetails: any): void {
    localStorage.setItem(CLASS_DETAILS_KEY, JSON.stringify(classDetails));
  }

  // Remove class details from localStorage
  removeClassDetails(): void {
    localStorage.removeItem(CLASS_DETAILS_KEY);
  }

  // Get class teacher from localStorage
  getClassTeacher(): string | null {
    return localStorage.getItem(CLASS_TEACHER_KEY);
  }

  // Set class teacher to localStorage
  setClassTeacher(classTeacher: string): void {
    localStorage.setItem(CLASS_TEACHER_KEY, classTeacher);
  }

  // Remove class teacher from localStorage
  removeClassTeacher(): void {
    localStorage.removeItem(CLASS_TEACHER_KEY);
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!this.getToken() && !!this.getUser();
  }

  async validateSession(sessionId: string): Promise<{
    exists: boolean;
    active: boolean;
    status: string | null;
    logoutType: string | null;
  }> {
    const response = await this.makeRequest<{
      success: boolean;
      data: {
        exists: boolean;
        active: boolean;
        status: string | null;
        logoutType: string | null;
      };
    }>(`/auth/session/${sessionId}/status`);
    return response.data;
  }

  /** Clear local auth state without calling logout API (e.g. after admin revoke). */
  clearLocalSession(): void {
    this.removeToken();
    this.removeUser();
    this.removeSessionId();
    this.removeTeacherId();
    this.removeSchoolDetails();
    this.removeClassDetails();
    this.removeClassTeacher();
    localStorage.removeItem('auth_password');
  }

  // Generic API request method
  private async makeRequest<T>(
    endpoint: string,
    options: {
      method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
      data?: any;
    } = {}
  ): Promise<T> {
    try {
      if (options.method === 'POST') {
        return await apiHelper.post(endpoint, options.data);
      } else {
        return await apiHelper.get(endpoint);
      }
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Login method
  async login(phoneNo: string, password: string, role: string, studentId?: string): Promise<any> {
    try {
      const credentials: any = {
        phoneNo,
        password,
        role,
        sessionMeta: getSessionMeta(),
      };

      if (studentId) {
        credentials.studentId = studentId;
      }

      const response = await this.makeRequest<any>(
        '/auth/login',
        {
          method: 'POST',
          data: credentials,
        }
      );

      // Check if the response indicates failure
      if (!response.success) {
        // Create an error object with the API response message
        const error: any = new Error(response.message || 'Login failed');
        error.response = response;
        throw error;
      }

      // If multiple accounts match, return the response immediately without session caching
      if (response.isMultiple) {
        return response;
      }

      // Store user data only on successful login
      this.setUser(response.user);
      
      // Store schoolId as a simple identifier for authentication
      // Since there's no JWT token, we'll use the schoolId as our auth identifier
      this.setToken(response.user.schoolId);

      const session = (response as ExtendedLoginResponse & { session?: { sessionId?: string; deviceId?: string } }).session;
      if (session?.sessionId) {
        this.setSessionId(session.sessionId);
      }
      if (session?.deviceId) {
        localStorage.setItem(DEVICE_ID_KEY, session.deviceId);
      }
      
      // Store teacherId if it exists (for teacher role)
      if (response.user.teacherId) {
        this.setTeacherId(response.user.teacherId);
        console.log('Stored teacherId:', response.user.teacherId);
      }

      // Store additional details if they exist
      if (response.schoolDetails) {
        this.setSchoolDetails(response.schoolDetails);
        console.log('Stored school details:', response.schoolDetails);
      }

      if (response.classDetails) {
        this.setClassDetails(response.classDetails);
        console.log('Stored class details:', response.classDetails);
      }

      if (response.classTeacher) {
        this.setClassTeacher(response.classTeacher);
        console.log('Stored class teacher:', response.classTeacher);
      }
      
      console.log('Login successful:', response.user);
      console.log('Stored schoolId:', response.user.schoolId);

      return response;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  }

  // Master Admin Login method
  async loginMasterAdmin(email: string, password: string): Promise<{ success: boolean; message: string; user: any }> {
    try {
      const credentials = {
        email,
        password,
        sessionMeta: getSessionMeta(),
      };

      const url = `${this.baseURL}/masterAdminAuth/login`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      // Parse response body regardless of status code
      const responseData = await response.json();

      // Check if login was successful (status 200 and has user data)
      if (response.ok && responseData.user) {
        // Store user data on successful login
        const userData = {
          ...responseData.user,
          role: 'master_admin',
          email: responseData.user.email || email
        };

        this.setUser(userData);
        
        // Store a token identifier (using email as identifier for master admin)
        this.setToken(userData.email || 'master_admin');

        if (responseData.session?.sessionId) {
          this.setSessionId(responseData.session.sessionId);
        }
        if (responseData.session?.deviceId) {
          localStorage.setItem(DEVICE_ID_KEY, responseData.session.deviceId);
        }
        
        console.log('Master admin login successful:', userData);

        return {
          success: true,
          message: responseData.message || 'Login successful',
          user: userData
        };
      } else {
        // Login failed - extract error message from response
        const errorMessage = responseData.message || 'Login failed. Please try again.';
        const loginError: any = new Error(errorMessage);
        loginError.response = { message: errorMessage };
        throw loginError;
      }
    } catch (error: any) {
      console.error('Master admin login failed:', error);
      
      // If error already has a message, re-throw it
      if (error.message && error.response) {
        throw error;
      }
      
      // Otherwise, create a new error with a generic message
      const loginError: any = new Error(error.message || 'Login failed. Please try again.');
      loginError.response = { message: loginError.message };
      throw loginError;
    }
  }

  // Logout method
  async logout(): Promise<void> {
    const sessionId = this.getSessionId();

    try {
      if (sessionId) {
        await this.makeRequest('/auth/logout', {
          method: 'POST',
          data: { sessionId },
        });
      }
    } catch (error) {
      console.error('Logout API call failed:', error);
      // Continue with local logout even if API call fails
    } finally {
      // Clear local storage
      this.removeToken();
      this.removeUser();
      this.removeSessionId();
      this.removeTeacherId();
      this.removeSchoolDetails();
      this.removeClassDetails();
      this.removeClassTeacher();
    }
  }

  // Refresh token method (if needed)
  async refreshToken(): Promise<void> {
    try {
      const response = await this.makeRequest<{ token: string }>(
        API_CONFIG.ENDPOINTS.AUTH.REFRESH,
        {
          method: 'POST',
        }
      );

      if (response.token) {
        this.setToken(response.token);
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
      // If refresh fails, logout the user
      this.logout();
      throw error;
    }
  }

  // Forgot password method
  async forgotPassword(email: string): Promise<ApiResponse> {
    return this.makeRequest<ApiResponse>(
      API_CONFIG.ENDPOINTS.AUTH.FORGOT_PASSWORD,
      {
        method: 'POST',
        data: { email },
      }
    );
  }

  // Reset password method
  async resetPassword(token: string, newPassword: string): Promise<ApiResponse> {
    return this.makeRequest<ApiResponse>(
      API_CONFIG.ENDPOINTS.AUTH.RESET_PASSWORD,
      {
        method: 'POST',
        data: { token, newPassword },
      }
    );
  }

  // Get user profile
  async getUserProfile(): Promise<any> {
    return this.makeRequest(API_CONFIG.ENDPOINTS.SCHOOL.PROFILE);
  }

  // Update user profile
  async updateUserProfile(profileData: any): Promise<ApiResponse> {
    return this.makeRequest<ApiResponse>(
      API_CONFIG.ENDPOINTS.SCHOOL.UPDATE_PROFILE,
      {
        method: 'PUT',
        data: profileData,
      }
    );
  }
}

// Create and export a singleton instance
export const authService = new AuthService();

// Export the class for testing purposes
export default AuthService;
