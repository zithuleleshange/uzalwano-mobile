import axios, { AxiosInstance, AxiosResponse } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  FamilyMember,
  FamilyRelationship,
  FamilyEvent,
  ApiResponse,
  PaginatedResponse
} from '../models/types';

class ApiService {
  private readonly api: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = __DEV__
      // ? 'http://10.0.2.2:8080' // Android emulator localhost
      ? 'https://0zh97rkk-8080.brs.devtunnels.ms/' // Android emulator localhost
      : 'https://0zh97rkk-8080.brs.devtunnels.ms/'; // Replace with production URL

    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor for authentication
    this.api.interceptors.request.use(
      async (config) => {
        // Add auth token if available
        const token = await AsyncStorage.getItem('authToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Handle unauthorized access
          AsyncStorage.removeItem('authToken');
        }
        return Promise.reject(error);
      }
    );
  }

  // Family Members API
  async getFamilyMembers(params?: {
    page?: number;
    size?: number;
    search?: string;
    gender?: string;
  }): Promise<PaginatedResponse<FamilyMember>> {
    const response = await this.api.get('/api/family-members', { params });
    return response.data;
  }

  async getFamilyMemberById(id: number): Promise<FamilyMember> {
    const response = await this.api.get(`/api/family-members/${id}`);
    return response.data;
  }

  async createFamilyMember(member: Omit<FamilyMember, 'id'>): Promise<FamilyMember> {
    const response = await this.api.post('/api/family-members', member);
    return response.data;
  }

  async updateFamilyMember(id: number, member: Partial<FamilyMember>): Promise<FamilyMember> {
    const response = await this.api.put(`/api/family-members/${id}`, member);
    return response.data;
  }

  async deleteFamilyMember(id: number): Promise<void> {
    await this.api.delete(`/api/family-members/${id}`);
  }

  async searchFamilyMembersByName(firstName?: string, lastName?: string): Promise<FamilyMember[]> {
    const params = new URLSearchParams();
    if (firstName) params.append('firstName', firstName);
    if (lastName) params.append('lastName', lastName);

    const response = await this.api.get(`/api/family-members/search/by-full-name?${params}`);
    return response.data;
  }

  async getFamilyMembersByGender(gender: string): Promise<FamilyMember[]> {
    const response = await this.api.get(`/api/family-members/search/by-gender?gender=${gender}`);
    return response.data;
  }

  // Family Relationships API
  async getFamilyRelationships(): Promise<FamilyRelationship[]> {
    const response = await this.api.get('/api/family-relationships');
    return response.data;
  }

  async getRelationshipById(id: number): Promise<FamilyRelationship> {
    const response = await this.api.get(`/api/family-relationships/${id}`);
    return response.data;
  }

  async createRelationship(relationship: Omit<FamilyRelationship, 'id'>): Promise<FamilyRelationship> {
    const response = await this.api.post('/api/family-relationships', relationship);
    return response.data;
  }

  async updateRelationship(id: number, relationship: Partial<FamilyRelationship>): Promise<FamilyRelationship> {
    const response = await this.api.put(`/api/family-relationships/${id}`, relationship);
    return response.data;
  }

  async deleteRelationship(id: number): Promise<void> {
    await this.api.delete(`/api/family-relationships/${id}`);
  }

  async getRelationshipsByPerson(personId: number): Promise<FamilyRelationship[]> {
    const response = await this.api.get(`/api/family-relationships/search/by-person/${personId}`);
    return response.data;
  }

  async getValidatedRelationships(): Promise<FamilyRelationship[]> {
    const response = await this.api.get('/api/family-relationships/search/validated');
    return response.data;
  }

  // Family Events API
  async getFamilyEvents(): Promise<FamilyEvent[]> {
    const response = await this.api.get('/api/family-events');
    return response.data;
  }

  async getEventById(id: number): Promise<FamilyEvent> {
    const response = await this.api.get(`/api/family-events/${id}`);
    return response.data;
  }

  async createEvent(event: Omit<FamilyEvent, 'id'>): Promise<FamilyEvent> {
    const response = await this.api.post('/api/family-events', event);
    return response.data;
  }

  async updateEvent(id: number, event: Partial<FamilyEvent>): Promise<FamilyEvent> {
    const response = await this.api.put(`/api/family-events/${id}`, event);
    return response.data;
  }

  async deleteEvent(id: number): Promise<void> {
    await this.api.delete(`/api/family-events/${id}`);
  }

  async getEventsByMember(memberId: number): Promise<FamilyEvent[]> {
    const response = await this.api.get(`/api/family-events/search/by-member/${memberId}`);
    return response.data;
  }

  // Utility methods
  async testConnection(): Promise<boolean> {
    try {
      await this.api.get('/api/family-members');
      return true;
    } catch (error) {
      return false;
    }
  }

  setBaseURL(url: string) {
    this.baseURL = url;
    this.api.defaults.baseURL = url;
  }

  getBaseURL(): string {
    return this.baseURL;
  }
}

export const apiService = new ApiService();
export default apiService;