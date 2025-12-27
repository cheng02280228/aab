# API Documentation

Complete REST API reference for the PPG Signal Collection System.

## Base URL

```
http://localhost:3000/api/v1
```

Replace with your actual server URL in production.

## Authentication

Currently, authentication is optional. If enabled via `API_KEY` in `.env`:

### API Key Authentication

Include API key in request headers:

```http
X-API-Key: your-api-key-here
```

Or as query parameter:
```
?apiKey=your-api-key-here
```

## Response Format

All API responses follow this format:

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "count": 10  // Optional, for list endpoints
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message",
  "errors": [  // Optional, for validation errors
    {
      "field": "rawSignal",
      "message": "Raw signal must be an array"
    }
  ]
}
```

## Endpoints

### Health Check

Check if API is running.

**GET** `/health`

#### Response

```json
{
  "success": true,
  "message": "PPG Signal API is running",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "version": "1.0.0"
}
```

---

### Submit Signal

Submit a new PPG signal for processing and storage.

**POST** `/signals`

#### Request Body

```json
{
  "rawSignal": [120, 122, 125, 124, 121, ...],
  "sampleRate": 30,
  "metadata": {
    "deviceType": "iPhone 13",
    "notes": "Morning measurement"
  }
}
```

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| rawSignal | Array<number> | Yes | Array of signal intensity values (50-1000 samples) |
| sampleRate | number | No | Sampling rate in Hz (default: 30) |
| metadata | object | No | Additional metadata about the measurement |

#### Validation Rules

- `rawSignal`: Must be array of 50-1000 numeric values
- `sampleRate`: Must be between 1-120 Hz
- Signal quality must be ≥ 0.7
- Heart rate must be between 40-200 BPM (if detected)

#### Response

**Status:** 201 Created

```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "heartRate": 72,
    "quality": 0.856,
    "duration": 10.0,
    "timestamp": "2024-01-15T10:30:00.000Z",
    "analysis": {
      "frequencyAnalysis": {
        "frequency": "1.20",
        "heartRate": 72,
        "confidence": 0.89
      },
      "peakCount": 12,
      "statistics": {
        "mean": "165.32",
        "stdDev": "12.45",
        "min": 142,
        "max": 189,
        "range": 47,
        "sampleCount": 300
      }
    }
  }
}
```

#### Error Responses

**400 Bad Request** - Validation error
```json
{
  "success": false,
  "errors": [
    {
      "field": "rawSignal",
      "message": "Signal must have at least 50 samples"
    }
  ]
}
```

**500 Internal Server Error** - Server error

---

### Get All Signals

Retrieve all stored signals with optional filtering.

**GET** `/signals`

#### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| startDate | ISO 8601 date | Filter signals after this date |
| endDate | ISO 8601 date | Filter signals before this date |
| minQuality | number (0-1) | Filter by minimum quality |
| limit | number (1-1000) | Maximum number of results |

#### Example Request

```http
GET /api/v1/signals?minQuality=0.8&limit=10
```

#### Response

**Status:** 200 OK

```json
{
  "success": true,
  "count": 10,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "timestamp": "2024-01-15T10:30:00.000Z",
      "heartRate": 72,
      "quality": 0.856,
      "duration": 10.0,
      "sampleRate": 30,
      "sampleCount": 300,
      "metadata": {
        "deviceType": "iPhone 13"
      }
    },
    // ... more signals
  ]
}
```

---

### Get Signal by ID

Retrieve a specific signal with complete data.

**GET** `/signals/:id`

#### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Signal ID |

#### Example Request

```http
GET /api/v1/signals/550e8400-e29b-41d4-a716-446655440000
```

#### Response

**Status:** 200 OK

```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "rawSignal": [120, 122, 125, 124, ...],
    "processedSignal": [0.12, 0.15, 0.18, ...],
    "heartRate": 72,
    "quality": 0.856,
    "duration": 10.0,
    "sampleRate": 30,
    "metadata": {},
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

#### Error Responses

**404 Not Found**
```json
{
  "success": false,
  "error": "Signal not found"
}
```

---

### Delete Signal

Delete a signal by ID.

**DELETE** `/signals/:id`

#### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Signal ID |

#### Response

**Status:** 200 OK

```json
{
  "success": true,
  "message": "Signal deleted successfully"
}
```

#### Error Responses

**404 Not Found** - Signal not found

---

### Analyze Signal

Analyze a signal without saving it to the database.

**POST** `/signals/analyze`

#### Request Body

```json
{
  "signal": [120, 122, 125, 124, 121, ...],
  "sampleRate": 30
}
```

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| signal | Array<number> | Yes | Signal data to analyze (min 150 samples) |
| sampleRate | number | No | Sampling rate in Hz (default: 30) |

#### Response

**Status:** 200 OK

```json
{
  "success": true,
  "data": {
    "heartRate": 72,
    "quality": 0.856,
    "duration": 10.0,
    "frequencyAnalysis": {
      "frequency": "1.20",
      "heartRate": 72,
      "confidence": 0.89
    },
    "peakCount": 12
  }
}
```

---

### Get Statistics

Get overall statistics about stored signals.

**GET** `/signals/stats`

#### Response

**Status:** 200 OK

```json
{
  "success": true,
  "data": {
    "total": 150,
    "avgHeartRate": "74.32",
    "avgQuality": "0.823",
    "latest": {
      "id": "...",
      "timestamp": "2024-01-15T10:30:00.000Z",
      "heartRate": 72
    },
    "oldest": {
      "id": "...",
      "timestamp": "2024-01-01T08:00:00.000Z",
      "heartRate": 68
    }
  }
}
```

---

### Export Signals

Export all signals in specified format.

**GET** `/signals/export`

#### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| format | string | Export format: `json` or `csv` (default: json) |

#### Example Requests

```http
GET /api/v1/signals/export?format=json
GET /api/v1/signals/export?format=csv
```

#### Response (JSON)

**Status:** 200 OK

**Headers:**
```
Content-Type: application/json
Content-Disposition: attachment; filename=ppg_signals.json
```

```json
{
  "exportDate": "2024-01-15T10:30:00.000Z",
  "count": 150,
  "signals": [...]
}
```

#### Response (CSV)

**Status:** 200 OK

**Headers:**
```
Content-Type: text/csv
Content-Disposition: attachment; filename=ppg_signals.csv
```

```csv
ID,Timestamp,Heart Rate,Quality,Duration,Sample Rate,Sample Count
550e8400-e29b-41d4-a716-446655440000,2024-01-15T10:30:00.000Z,72,0.856,10.00,30,300
...
```

---

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **Limit**: 100 requests per minute per IP address
- **Response**: 429 Too Many Requests

```json
{
  "success": false,
  "error": "Too many requests. Please try again later."
}
```

## Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (invalid API key) |
| 404 | Not Found |
| 429 | Too Many Requests (rate limit) |
| 500 | Internal Server Error |

## CORS

Cross-Origin Resource Sharing (CORS) is configured to allow:

- Origins specified in `ALLOWED_ORIGINS` environment variable
- Credentials: Enabled
- Methods: GET, POST, DELETE, OPTIONS

## Data Model

### Signal Object

```typescript
{
  id: string (UUID),
  timestamp: string (ISO 8601),
  rawSignal: number[],
  processedSignal: number[],
  heartRate: number | null,
  quality: number (0-1),
  duration: number (seconds),
  sampleRate: number (Hz),
  metadata: object,
  createdAt: string (ISO 8601),
  updatedAt: string (ISO 8601)
}
```

### Quality Levels

| Quality | Range | Description |
|---------|-------|-------------|
| Excellent | 0.9 - 1.0 | Very high quality signal |
| Good | 0.75 - 0.89 | Reliable measurement |
| Fair | 0.6 - 0.74 | Acceptable quality |
| Poor | < 0.6 | Low quality, unreliable |

## Example Usage

### JavaScript (Fetch API)

```javascript
// Submit signal
const submitSignal = async (rawSignal, sampleRate) => {
  const response = await fetch('http://localhost:3000/api/v1/signals', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      rawSignal,
      sampleRate,
      metadata: {
        userAgent: navigator.userAgent
      }
    })
  });

  return await response.json();
};

// Get all signals
const getSignals = async () => {
  const response = await fetch('http://localhost:3000/api/v1/signals?limit=10');
  return await response.json();
};
```

### cURL

```bash
# Submit signal
curl -X POST http://localhost:3000/api/v1/signals \
  -H "Content-Type: application/json" \
  -d '{"rawSignal": [120,122,125,124,121], "sampleRate": 30}'

# Get signals
curl http://localhost:3000/api/v1/signals?limit=10

# Get specific signal
curl http://localhost:3000/api/v1/signals/550e8400-e29b-41d4-a716-446655440000

# Delete signal
curl -X DELETE http://localhost:3000/api/v1/signals/550e8400-e29b-41d4-a716-446655440000

# Export as CSV
curl http://localhost:3000/api/v1/signals/export?format=csv -o signals.csv
```

### Python (requests)

```python
import requests

# Submit signal
response = requests.post(
    'http://localhost:3000/api/v1/signals',
    json={
        'rawSignal': [120, 122, 125, 124, 121],
        'sampleRate': 30
    }
)
print(response.json())

# Get signals
response = requests.get('http://localhost:3000/api/v1/signals?limit=10')
signals = response.json()['data']
```

## Webhooks (Future Feature)

Future versions may support webhooks for real-time notifications:

```json
{
  "url": "https://your-server.com/webhook",
  "events": ["signal.created", "signal.analyzed"],
  "secret": "webhook-secret"
}
```

## Versioning

Current API version: **v1**

Future versions will be accessible via:
- `/api/v2/...`
- Version header: `X-API-Version: 2`

## Best Practices

1. **Always validate input** before submitting
2. **Handle errors gracefully** with try-catch
3. **Implement retry logic** for network failures
4. **Cache responses** when appropriate
5. **Use pagination** for large datasets (via limit parameter)
6. **Include meaningful metadata** with submissions
7. **Monitor rate limits** to avoid throttling

## Support

For API issues or questions:
- Check error messages for details
- Review validation requirements
- Test with smaller datasets
- Check server logs for debugging
