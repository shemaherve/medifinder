const errorResponse = {
  description: 'The request failed.',
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
}

const jsonBody = (schema, required = true) => ({
  required,
  content: { 'application/json': { schema } },
})

const success = (description = 'Request completed successfully.', schema = { type: 'object', additionalProperties: true }) => ({
  description,
  content: { 'application/json': { schema } },
})
const noContent = (description) => ({ description })

const auth = [{ sessionCookie: [] }]
const pageParameters = [
  { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Optional case-insensitive search.' },
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
]
const idParameter = (name, description) => ({ name, in: 'path', required: true, description, schema: { type: 'string', format: 'uuid' } })

export const openapiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'MedFinder API',
    version: '1.0.0',
    description: [
      'HTTP API for MedFinder, a Rwanda pharmacy medicine discovery and reservation platform.',
      '',
      'All data is served from PostgreSQL through Prisma. Authentication uses an HTTP-only session cookie named `medfinder_session`. Sign in through `/auth/login` or register through an account endpoint before using protected routes. Swagger UI sends cookies automatically when it is opened from the API origin.',
      '',
      'Prices are integer Rwandan francs (RWF). Pharmacy distance is `null` until location coordinates are added. Image upload requires Cloudinary environment credentials. Password recovery sends email only when SMTP is configured; in development without SMTP the response contains a local reset URL.',
    ].join('\n'),
  },
  servers: [{ url: '/api', description: 'Current MedFinder API server' }],
  tags: [
    { name: 'Health and documentation' }, { name: 'Authentication' }, { name: 'Public catalog' },
    { name: 'Patient reservations' }, { name: 'Pharmacy workspace' }, { name: 'Administrator' }, { name: 'Uploads' },
  ],
  security: auth,
  paths: {
    '/health': {
      get: { tags: ['Health and documentation'], summary: 'Check API health', security: [], responses: { 200: { description: 'API is responding.', content: { 'application/json': { schema: { type: 'object', properties: { status: { type: 'string', example: 'ok' } } } } } } } },
    },
    '/docs': {
      get: { tags: ['Health and documentation'], summary: 'Open Swagger UI', security: [], responses: { 200: { description: 'Interactive API documentation.', content: { 'text/html': { schema: { type: 'string' } } } } } },
    },
    '/docs/openapi.json': {
      get: { tags: ['Health and documentation'], summary: 'Get the OpenAPI specification', security: [], responses: { 200: success('OpenAPI 3.0.3 document.', { type: 'object', properties: { openapi: { type: 'string' }, info: { type: 'object' }, paths: { type: 'object' }, components: { type: 'object' } } }) } },
    },
    '/auth/register/patient': {
      post: { tags: ['Authentication'], summary: 'Create a patient account and sign in', security: [], requestBody: jsonBody({ $ref: '#/components/schemas/PatientRegistration' }), responses: { 201: success('Account created. A session cookie is set.', { $ref: '#/components/schemas/SessionResponse' }), 400: errorResponse, 409: errorResponse, 429: errorResponse } },
    },
    '/auth/register/pharmacy': {
      post: { tags: ['Authentication'], summary: 'Register a pharmacy and sign in', description: 'New pharmacy accounts begin unverified and require administrator review.', security: [], requestBody: jsonBody({ $ref: '#/components/schemas/PharmacyRegistration' }), responses: { 201: success('Pharmacy account created. A session cookie is set.', { $ref: '#/components/schemas/SessionResponse' }), 400: errorResponse, 409: errorResponse, 429: errorResponse } },
    },
    '/auth/login': {
      post: { tags: ['Authentication'], summary: 'Sign in', security: [], requestBody: jsonBody({ $ref: '#/components/schemas/LoginRequest' }), responses: { 200: success('Signed in. A session cookie is set.', { $ref: '#/components/schemas/SessionResponse' }), 400: errorResponse, 401: errorResponse, 429: errorResponse } },
    },
    '/auth/me': {
      get: { tags: ['Authentication'], summary: 'Get the signed-in account', responses: { 200: success('Current account.', { $ref: '#/components/schemas/SessionResponse' }), 401: errorResponse } },
    },
    '/auth/profile': {
      patch: { tags: ['Authentication'], summary: 'Update patient or pharmacy profile', description: 'The account role determines the accepted profile fields. Image URLs must be HTTPS Cloudinary URLs returned by the upload endpoint.', requestBody: jsonBody({ $ref: '#/components/schemas/ProfileUpdate' }), responses: { 200: success('Updated account profile.', { $ref: '#/components/schemas/SessionResponse' }), 400: errorResponse, 401: errorResponse } },
    },
    '/auth/password': {
      patch: { tags: ['Authentication'], summary: 'Change password for the signed-in account', requestBody: jsonBody({ $ref: '#/components/schemas/ChangePasswordRequest' }), responses: { 204: noContent('Password changed; other sessions were revoked.'), 400: errorResponse, 401: errorResponse } },
    },
    '/auth/forgot-password': {
      post: { tags: ['Authentication'], summary: 'Request password reset', description: 'Returns a generic message whether or not the account exists. Requires SMTP in production; development without SMTP includes `debugResetUrl`.', security: [], requestBody: jsonBody({ $ref: '#/components/schemas/ForgotPasswordRequest' }), responses: { 202: success('Reset instructions queued or account not found.'), 400: errorResponse, 429: errorResponse, 503: errorResponse } },
    },
    '/auth/reset-password': {
      post: { tags: ['Authentication'], summary: 'Set a new password from a reset token', security: [], requestBody: jsonBody({ $ref: '#/components/schemas/ResetPasswordRequest' }), responses: { 204: noContent('Password reset; existing sessions were revoked.'), 400: errorResponse, 429: errorResponse } },
    },
    '/auth/logout': {
      post: { tags: ['Authentication'], summary: 'Sign out the current session', responses: { 204: noContent('Current session revoked and cookie cleared.') } },
    },
    '/catalog/medicines': {
      get: { tags: ['Public catalog'], summary: 'Search medicines with available pharmacy offers', security: [], parameters: [{ name: 'q', in: 'query', schema: { type: 'string', maxLength: 120 }, description: 'Search name, generic name, or category.' }], responses: { 200: success('Available medicines and price offers from active inventory listings.', { $ref: '#/components/schemas/CatalogResponse' }), 400: errorResponse } },
    },
    '/catalog/pharmacies': {
      get: { tags: ['Public catalog'], summary: 'Find pharmacies with available inventory', security: [], parameters: [{ name: 'q', in: 'query', schema: { type: 'string', maxLength: 120 }, description: 'Search pharmacy, district, or address.' }], responses: { 200: success('Pharmacies with available listings. `distance` is null until coordinates are configured.', { $ref: '#/components/schemas/PharmacyListResponse' }), 400: errorResponse } },
    },
    '/catalog/pharmacies/{pharmacyId}': {
      get: { tags: ['Public catalog'], summary: 'Get a pharmacy and available medicines', security: [], parameters: [idParameter('pharmacyId', 'Pharmacy profile UUID.')], responses: { 200: success('Pharmacy details and available inventory.', { $ref: '#/components/schemas/PharmacyDetailsResponse' }), 400: errorResponse, 404: errorResponse } },
    },
    '/reservations/mine': {
      get: { tags: ['Patient reservations'], summary: 'List the signed-in patient’s reservations', responses: { 200: success('Reservations in newest-first order.', { $ref: '#/components/schemas/ReservationListResponse' }), 401: errorResponse, 403: errorResponse } },
    },
    '/reservations': {
      post: { tags: ['Patient reservations'], summary: 'Reserve medicine from an inventory listing', description: 'Available quantity is decremented atomically. Price is captured when the reservation is created.', requestBody: jsonBody({ $ref: '#/components/schemas/CreateReservationRequest' }), responses: { 201: success('Reservation created with Pending status.', { $ref: '#/components/schemas/ReservationItemResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse, 409: errorResponse } },
    },
    '/reservations/{reservationId}/cancel': {
      post: { tags: ['Patient reservations'], summary: 'Cancel a pending patient reservation', parameters: [idParameter('reservationId', 'Reservation UUID.')], responses: { 200: success('Reservation cancelled and its quantity returned to inventory.', { $ref: '#/components/schemas/ReservationItemResponse' }), 401: errorResponse, 403: errorResponse, 404: errorResponse, 409: errorResponse } },
    },
    '/pharmacy/profile': {
      get: { tags: ['Pharmacy workspace'], summary: 'Get the signed-in pharmacy profile', responses: { 200: success('Pharmacy business profile.', { $ref: '#/components/schemas/PharmacyProfileResponse' }), 401: errorResponse, 403: errorResponse } },
    },
    '/pharmacy/settings': {
      get: { tags: ['Pharmacy workspace'], summary: 'Get pharmacy notification settings', responses: { 200: success('Persisted notification preferences.', { $ref: '#/components/schemas/PharmacySettingsResponse' }), 401: errorResponse, 403: errorResponse } },
      patch: { tags: ['Pharmacy workspace'], summary: 'Update pharmacy notification settings', requestBody: jsonBody({ $ref: '#/components/schemas/PharmacySettingsUpdate' }), responses: { 200: success('Updated settings.', { $ref: '#/components/schemas/PharmacySettingsResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse } },
    },
    '/pharmacy/overview': {
      get: { tags: ['Pharmacy workspace'], summary: 'Get live pharmacy dashboard statistics', responses: { 200: success('Counts and activity calculated from persisted data.'), 401: errorResponse, 403: errorResponse } },
    },
    '/pharmacy/inventory': {
      get: { tags: ['Pharmacy workspace'], summary: 'List pharmacy inventory', parameters: [{ name: 'search', in: 'query', schema: { type: 'string', maxLength: 120 } }, { name: 'includeArchived', in: 'query', schema: { type: 'boolean', default: false } }], responses: { 200: success('Inventory listings and medicine details.', { $ref: '#/components/schemas/InventoryListResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse } },
      post: { tags: ['Pharmacy workspace'], summary: 'Add or restore a medicine listing', description: 'Matches an existing medicine by case-insensitive name and form; otherwise creates the medicine and listing. Re-adding a prior listing restores it.', requestBody: jsonBody({ $ref: '#/components/schemas/InventoryCreate' }), responses: { 201: success('Inventory listing created or updated.', { $ref: '#/components/schemas/InventoryItemResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse } },
    },
    '/pharmacy/inventory/{listingId}': {
      patch: { tags: ['Pharmacy workspace'], summary: 'Update listing price or quantity', parameters: [idParameter('listingId', 'Inventory listing UUID.')], requestBody: jsonBody({ $ref: '#/components/schemas/InventoryUpdate' }), responses: { 200: success('Inventory listing updated.', { $ref: '#/components/schemas/InventoryItemResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse, 404: errorResponse } },
      delete: { tags: ['Pharmacy workspace'], summary: 'Archive a pharmacy listing', description: 'A listing with active reservations cannot be archived.', parameters: [idParameter('listingId', 'Inventory listing UUID.')], responses: { 204: noContent('Listing archived.'), 401: errorResponse, 403: errorResponse, 404: errorResponse, 409: errorResponse } },
    },
    '/pharmacy/reservations': {
      get: { tags: ['Pharmacy workspace'], summary: 'List current or historical pharmacy reservations', parameters: [{ name: 'history', in: 'query', schema: { type: 'boolean', default: false } }, { name: 'status', in: 'query', schema: { $ref: '#/components/schemas/ReservationStatus' } }, { name: 'search', in: 'query', schema: { type: 'string', maxLength: 120 } }], responses: { 200: success('Reservations belonging to this pharmacy.', { $ref: '#/components/schemas/ReservationListResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse } },
    },
    '/pharmacy/reservations/{reservationId}/status': {
      patch: { tags: ['Pharmacy workspace'], summary: 'Advance a pharmacy reservation status', description: 'Allowed transitions are Pending → Confirmed → Ready for collection → Completed. Pending, Confirmed, or Ready reservations may be cancelled; cancellation returns quantity to inventory.', parameters: [idParameter('reservationId', 'Reservation UUID.')], requestBody: jsonBody({ $ref: '#/components/schemas/ReservationStatusUpdate' }), responses: { 200: success('Reservation status updated.', { $ref: '#/components/schemas/ReservationItemResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse, 404: errorResponse, 409: errorResponse } },
    },
    '/admin/overview': {
      get: { tags: ['Administrator'], summary: 'Get platform statistics and recent activity', responses: { 200: success('Live platform counts, 30-day activity, and latest reservations.'), 401: errorResponse, 403: errorResponse } },
    },
    '/admin/patients': {
      get: { tags: ['Administrator'], summary: 'Search and paginate patient accounts', parameters: pageParameters, responses: { 200: success('Patient records and pagination metadata.', { $ref: '#/components/schemas/PaginatedResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse } },
    },
    '/admin/patients/{userId}/status': {
      patch: { tags: ['Administrator'], summary: 'Activate or deactivate a patient account', parameters: [idParameter('userId', 'Patient account UUID.')], requestBody: jsonBody({ type: 'object', required: ['isActive'], properties: { isActive: { type: 'boolean' } } }), responses: { 200: success('Patient status updated.'), 400: errorResponse, 401: errorResponse, 403: errorResponse, 404: errorResponse } },
    },
    '/admin/pharmacies': {
      get: { tags: ['Administrator'], summary: 'Search and paginate pharmacy accounts', parameters: [...pageParameters, { name: 'verified', in: 'query', schema: { type: 'boolean' } }], responses: { 200: success('Pharmacy profiles, owner details, and listing totals.', { $ref: '#/components/schemas/PaginatedResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse } },
    },
    '/admin/pharmacies/{pharmacyId}/verification': {
      patch: { tags: ['Administrator'], summary: 'Verify or unverify a pharmacy', parameters: [idParameter('pharmacyId', 'Pharmacy profile UUID.')], requestBody: jsonBody({ type: 'object', required: ['isVerified'], properties: { isVerified: { type: 'boolean' } } }), responses: { 200: success('Pharmacy verification updated.'), 400: errorResponse, 401: errorResponse, 403: errorResponse, 404: errorResponse } },
    },
    '/admin/medicines': {
      get: { tags: ['Administrator'], summary: 'Search and paginate medicine records', parameters: pageParameters, responses: { 200: success('Medicine data with listing counts and prices.', { $ref: '#/components/schemas/PaginatedResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse } },
      post: { tags: ['Administrator'], summary: 'Create a medicine catalog record', requestBody: jsonBody({ $ref: '#/components/schemas/MedicineInput' }), responses: { 201: success('Medicine created.'), 400: errorResponse, 401: errorResponse, 403: errorResponse, 409: errorResponse } },
    },
    '/admin/medicines/{medicineId}': {
      patch: { tags: ['Administrator'], summary: 'Update a medicine catalog record', parameters: [idParameter('medicineId', 'Medicine UUID.')], requestBody: jsonBody({ $ref: '#/components/schemas/MedicineUpdate' }), responses: { 200: success('Medicine updated.'), 400: errorResponse, 401: errorResponse, 403: errorResponse, 404: errorResponse, 409: errorResponse } },
      delete: { tags: ['Administrator'], summary: 'Delete an unlisted medicine catalog record', description: 'A medicine linked to inventory cannot be deleted.', parameters: [idParameter('medicineId', 'Medicine UUID.')], responses: { 204: noContent('Medicine deleted.'), 401: errorResponse, 403: errorResponse, 404: errorResponse, 409: errorResponse } },
    },
    '/admin/reservations': {
      get: { tags: ['Administrator'], summary: 'Search and paginate platform reservations', parameters: [...pageParameters, { name: 'status', in: 'query', schema: { $ref: '#/components/schemas/ReservationStatus' } }], responses: { 200: success('Reservation records and pagination metadata.', { $ref: '#/components/schemas/PaginatedResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse } },
    },
    '/admin/reservations/{reservationId}/status': {
      patch: { tags: ['Administrator'], summary: 'Update a reservation status', parameters: [idParameter('reservationId', 'Reservation UUID.')], requestBody: jsonBody({ $ref: '#/components/schemas/ReservationStatusUpdate' }), responses: { 200: success('Reservation status updated.'), 400: errorResponse, 401: errorResponse, 403: errorResponse, 404: errorResponse, 409: errorResponse } },
    },
    '/admin/reports': {
      get: { tags: ['Administrator'], summary: 'Get reservation analytics', parameters: [{ name: 'days', in: 'query', schema: { type: 'integer', minimum: 7, maximum: 365, default: 30 } }], responses: { 200: success('Reservation counts, activity by day, and category totals.'), 400: errorResponse, 401: errorResponse, 403: errorResponse } },
    },
    '/uploads/images': {
      post: { tags: ['Uploads'], summary: 'Upload a profile or pharmacy image to Cloudinary', description: 'Accepts a JPG, PNG, or WebP image up to 5 MB. The returned HTTPS URL can be saved with PATCH `/auth/profile` as `avatarUrl` for patients/admins or `photoUrl` for pharmacies. Requires Cloudinary configuration.', requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', required: ['image', 'purpose'], properties: { image: { type: 'string', format: 'binary' }, purpose: { type: 'string', enum: ['avatar', 'pharmacy-photo'] } } } } } }, responses: { 201: success('Image uploaded.', { $ref: '#/components/schemas/ImageUploadResponse' }), 400: errorResponse, 401: errorResponse, 403: errorResponse, 413: errorResponse, 503: errorResponse } },
    },
  },
  components: {
    securitySchemes: {
      sessionCookie: { type: 'apiKey', in: 'cookie', name: 'medfinder_session', description: 'HTTP-only session cookie set by login or registration.' },
    },
    schemas: {
      Error: { type: 'object', properties: { error: { type: 'string' } }, required: ['error'] },
      ReservationStatus: { type: 'string', enum: ['Pending', 'Confirmed', 'Ready for collection', 'Completed', 'Cancelled'] },
      SessionResponse: { type: 'object', required: ['user'], properties: { user: { $ref: '#/components/schemas/SessionUser' } } },
      SessionUser: { type: 'object', required: ['id', 'name', 'email', 'role', 'pharmacy'], properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, email: { type: 'string', format: 'email' }, role: { type: 'string', enum: ['patient', 'pharmacy', 'admin'] }, phone: { type: 'string', nullable: true }, area: { type: 'string', nullable: true }, avatarUrl: { type: 'string', format: 'uri', nullable: true }, pharmacy: { type: 'object', nullable: true, allOf: [{ $ref: '#/components/schemas/PharmacyProfileSummary' }] } } },
      PharmacyProfileSummary: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, district: { type: 'string' }, address: { type: 'string' }, openingHours: { type: 'string', nullable: true }, verified: { type: 'boolean' }, photoUrl: { type: 'string', format: 'uri', nullable: true } } },
      PharmacySummary: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, area: { type: 'string' }, address: { type: 'string' }, district: { type: 'string' }, phone: { type: 'string', nullable: true }, openingHours: { type: 'string', nullable: true }, photoUrl: { type: 'string', format: 'uri', nullable: true }, distance: { type: 'number', nullable: true }, color: { type: 'string' }, initials: { type: 'string' }, verified: { type: 'boolean' } } },
      MedicineSummary: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, generic: { type: 'string', nullable: true }, category: { type: 'string' }, description: { type: 'string' }, form: { type: 'string' }, image: { type: 'string' } } },
      CatalogMedicine: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, generic: { type: 'string' }, category: { type: 'string' }, description: { type: 'string' }, form: { type: 'string' }, image: { type: 'string' }, offers: { type: 'array', items: { $ref: '#/components/schemas/MedicineOffer' } } } },
      MedicineOffer: { type: 'object', properties: { listingId: { type: 'string', format: 'uuid' }, pharmacyId: { type: 'string', format: 'uuid' }, price: { type: 'integer', description: 'Price in RWF.' }, quantity: { type: 'integer' }, pharmacy: { $ref: '#/components/schemas/PharmacySummary' } } },
      CatalogResponse: { type: 'object', properties: { items: { type: 'array', items: { $ref: '#/components/schemas/CatalogMedicine' } }, pharmacies: { type: 'array', items: { $ref: '#/components/schemas/PharmacySummary' } } } },
      PharmacyListResponse: { type: 'object', properties: { items: { type: 'array', items: { $ref: '#/components/schemas/PharmacySummary' } } } },
      PharmacyDetailsResponse: { type: 'object', properties: { item: { type: 'object', allOf: [{ $ref: '#/components/schemas/PharmacySummary' }], properties: { medicines: { type: 'array', items: { type: 'object', properties: { listingId: { type: 'string', format: 'uuid' }, price: { type: 'integer' }, quantity: { type: 'integer' }, medicine: { $ref: '#/components/schemas/MedicineSummary' } } } } } } } },
      PharmacyProfileResponse: { type: 'object', properties: { item: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, businessName: { type: 'string' }, district: { type: 'string' }, address: { type: 'string' }, openingHours: { type: 'string', nullable: true }, isVerified: { type: 'boolean' }, photoUrl: { type: 'string', format: 'uri', nullable: true }, notifyReservationEmail: { type: 'boolean' }, notifyReservationSms: { type: 'boolean' }, notifyLowStock: { type: 'boolean' }, user: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, email: { type: 'string', format: 'email' }, phone: { type: 'string', nullable: true }, isActive: { type: 'boolean' } } } } } } },
      Reservation: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, reference: { type: 'string' }, patient: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, phone: { type: 'string', nullable: true } } }, medicine: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, category: { type: 'string' }, form: { type: 'string' }, image: { type: 'string' } } }, pharmacy: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, area: { type: 'string' } } }, quantity: { type: 'integer' }, price: { type: 'integer', description: 'Unit price in RWF.' }, total: { type: 'integer', description: 'Total price in RWF.' }, status: { $ref: '#/components/schemas/ReservationStatus' }, createdAt: { type: 'string', format: 'date-time' } } },
      ReservationItemResponse: { type: 'object', properties: { item: { $ref: '#/components/schemas/Reservation' } } },
      ReservationListResponse: { type: 'object', properties: { items: { type: 'array', items: { $ref: '#/components/schemas/Reservation' } } } },
      PaginatedResponse: { type: 'object', properties: { items: { type: 'array', items: { type: 'object', additionalProperties: true } }, pagination: { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' } } } } },
      ImageUploadResponse: { type: 'object', properties: { url: { type: 'string', format: 'uri' }, publicId: { type: 'string' }, format: { type: 'string' }, bytes: { type: 'integer' } } },
      InventoryItem: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, price: { type: 'integer', description: 'Unit price in RWF.' }, quantity: { type: 'integer' }, isActive: { type: 'boolean' }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' }, medicine: { $ref: '#/components/schemas/MedicineSummary' } } },
      InventoryItemResponse: { type: 'object', properties: { item: { $ref: '#/components/schemas/InventoryItem' } } },
      InventoryListResponse: { type: 'object', properties: { items: { type: 'array', items: { $ref: '#/components/schemas/InventoryItem' } } } },
      PharmacySettingsResponse: { type: 'object', properties: { settings: { type: 'object', properties: { notifyReservationEmail: { type: 'boolean' }, notifyReservationSms: { type: 'boolean' }, notifyLowStock: { type: 'boolean' }, updatedAt: { type: 'string', format: 'date-time' } } } } },
      PatientRegistration: { type: 'object', required: ['name', 'email', 'password', 'phone'], properties: { name: { type: 'string', minLength: 2, maxLength: 120 }, email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password', minLength: 8, maxLength: 72 }, phone: { type: 'string', minLength: 7, maxLength: 32 }, area: { type: 'string', maxLength: 120 } } },
      PharmacyRegistration: { type: 'object', required: ['name', 'businessName', 'email', 'password', 'phone', 'district', 'address'], properties: { name: { type: 'string', minLength: 2, maxLength: 120, description: 'Account holder name.' }, businessName: { type: 'string', minLength: 2, maxLength: 160 }, email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password', minLength: 8, maxLength: 72 }, phone: { type: 'string', minLength: 7, maxLength: 32 }, district: { type: 'string', minLength: 2, maxLength: 120 }, address: { type: 'string', minLength: 3, maxLength: 240 }, openingHours: { type: 'string', maxLength: 120 } } },
      LoginRequest: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password' } } },
      ForgotPasswordRequest: { type: 'object', required: ['email'], properties: { email: { type: 'string', format: 'email' } } },
      ResetPasswordRequest: { type: 'object', required: ['token', 'password'], properties: { token: { type: 'string', minLength: 32, maxLength: 128 }, password: { type: 'string', format: 'password', minLength: 8, maxLength: 72 } } },
      ChangePasswordRequest: { type: 'object', required: ['currentPassword', 'password'], properties: { currentPassword: { type: 'string', format: 'password' }, password: { type: 'string', format: 'password', minLength: 8, maxLength: 72 } } },
      ProfileUpdate: { type: 'object', description: 'Patient fields: name, phone, area, avatarUrl. Pharmacy fields: name, phone, businessName, district, address, openingHours, photoUrl.', minProperties: 1, properties: { name: { type: 'string', minLength: 2, maxLength: 120 }, phone: { type: 'string', minLength: 7, maxLength: 32 }, area: { type: 'string', maxLength: 120 }, district: { type: 'string', minLength: 2, maxLength: 120 }, businessName: { type: 'string', minLength: 2, maxLength: 160 }, address: { type: 'string', minLength: 3, maxLength: 240 }, openingHours: { type: 'string', maxLength: 120 }, avatarUrl: { type: 'string', format: 'uri', maxLength: 500 }, photoUrl: { type: 'string', format: 'uri', maxLength: 500 } } },
      CreateReservationRequest: { type: 'object', required: ['listingId', 'quantity'], properties: { listingId: { type: 'string', format: 'uuid' }, quantity: { type: 'integer', minimum: 1, maximum: 999 } } },
      ReservationStatusUpdate: { type: 'object', required: ['status'], properties: { status: { $ref: '#/components/schemas/ReservationStatus' } } },
      PharmacySettingsUpdate: { type: 'object', minProperties: 1, properties: { notifyReservationEmail: { type: 'boolean' }, notifyReservationSms: { type: 'boolean' }, notifyLowStock: { type: 'boolean' } } },
      InventoryCreate: { type: 'object', required: ['name', 'category', 'form', 'price', 'quantity'], properties: { name: { type: 'string', minLength: 2, maxLength: 160 }, generic: { type: 'string', maxLength: 160 }, category: { type: 'string', minLength: 2, maxLength: 80 }, description: { type: 'string', maxLength: 500 }, form: { type: 'string', minLength: 2, maxLength: 120 }, image: { type: 'string', maxLength: 40 }, price: { type: 'integer', minimum: 1, maximum: 100000000, description: 'Unit price in RWF.' }, quantity: { type: 'integer', minimum: 0, maximum: 1000000 } } },
      InventoryUpdate: { type: 'object', minProperties: 1, properties: { price: { type: 'integer', minimum: 1, maximum: 100000000, description: 'Unit price in RWF.' }, quantity: { type: 'integer', minimum: 0, maximum: 1000000 } } },
      MedicineInput: { type: 'object', required: ['name', 'category', 'form'], properties: { name: { type: 'string', minLength: 2, maxLength: 160 }, generic: { type: 'string', maxLength: 160 }, category: { type: 'string', minLength: 2, maxLength: 80 }, description: { type: 'string', maxLength: 500 }, form: { type: 'string', minLength: 2, maxLength: 120 }, image: { type: 'string', maxLength: 40 } } },
      MedicineUpdate: { type: 'object', minProperties: 1, properties: { name: { type: 'string', minLength: 2, maxLength: 160 }, generic: { type: 'string', maxLength: 160 }, category: { type: 'string', minLength: 2, maxLength: 80 }, description: { type: 'string', maxLength: 500 }, form: { type: 'string', minLength: 2, maxLength: 120 }, image: { type: 'string', maxLength: 40 } } },
    },
  },
}
