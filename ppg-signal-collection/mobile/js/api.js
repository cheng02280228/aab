/**
 * API Communication Module
 * Handles all API requests to the backend
 */

class API {
  constructor() {
    this.baseURL = window.location.origin + window.PPG_CONSTANTS.API_ENDPOINTS.BASE_URL;
  }

  /**
   * Generic request handler
   */
  async request(endpoint, options = {}) {
    const url = this.baseURL + endpoint;

    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const config = {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('API request error:', error);
      throw error;
    }
  }

  /**
   * Check API health
   */
  async checkHealth() {
    return this.request(window.PPG_CONSTANTS.API_ENDPOINTS.HEALTH);
  }

  /**
   * Submit PPG signal to server
   */
  async submitSignal(signalData) {
    return this.request(window.PPG_CONSTANTS.API_ENDPOINTS.SIGNALS, {
      method: 'POST',
      body: JSON.stringify(signalData),
    });
  }

  /**
   * Get all signals with optional filters
   */
  async getSignals(filters = {}) {
    const queryParams = new URLSearchParams();

    if (filters.startDate) queryParams.append('startDate', filters.startDate);
    if (filters.endDate) queryParams.append('endDate', filters.endDate);
    if (filters.minQuality) queryParams.append('minQuality', filters.minQuality);
    if (filters.limit) queryParams.append('limit', filters.limit);

    const endpoint = window.PPG_CONSTANTS.API_ENDPOINTS.SIGNALS +
      (queryParams.toString() ? '?' + queryParams.toString() : '');

    return this.request(endpoint);
  }

  /**
   * Get a specific signal by ID
   */
  async getSignalById(id) {
    const endpoint = window.PPG_CONSTANTS.API_ENDPOINTS.SIGNAL_BY_ID.replace(':id', id);
    return this.request(endpoint);
  }

  /**
   * Delete a signal by ID
   */
  async deleteSignal(id) {
    const endpoint = window.PPG_CONSTANTS.API_ENDPOINTS.SIGNAL_BY_ID.replace(':id', id);
    return this.request(endpoint, {
      method: 'DELETE',
    });
  }

  /**
   * Analyze signal without saving
   */
  async analyzeSignal(signal, sampleRate) {
    return this.request(window.PPG_CONSTANTS.API_ENDPOINTS.ANALYZE, {
      method: 'POST',
      body: JSON.stringify({ signal, sampleRate }),
    });
  }

  /**
   * Get statistics
   */
  async getStats() {
    return this.request(window.PPG_CONSTANTS.API_ENDPOINTS.STATS);
  }

  /**
   * Export signals
   */
  async exportSignals(format = 'json') {
    const endpoint = window.PPG_CONSTANTS.API_ENDPOINTS.EXPORT + `?format=${format}`;
    const url = this.baseURL + endpoint;

    // Open in new window for download
    window.open(url, '_blank');
  }
}

// Make available globally
window.API = new API();
