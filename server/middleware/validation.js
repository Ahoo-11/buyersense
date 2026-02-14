const { body, param, query, validationResult } = require('express-validator');

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// Lead validation rules
const validateLead = [
  body('company.name')
    .notEmpty()
    .withMessage('Company name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Company name must be 2-100 characters'),
  
  body('company.domain')
    .notEmpty()
    .withMessage('Domain is required')
    .matches(/^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/)
    .withMessage('Invalid domain format'),
  
  body('company.industry')
    .optional()
    .isIn(['technology', 'saas', 'finance', 'healthcare', 'e-commerce', 'manufacturing', 'consulting', 'education', 'retail', 'other'])
    .withMessage('Invalid industry'),
  
  body('company.companySize')
    .optional()
    .isIn(['startup', 'small', 'medium', 'large', 'enterprise'])
    .withMessage('Invalid company size'),
  
  handleValidationErrors
];

module.exports = {
  validateLead,
  handleValidationErrors
};
