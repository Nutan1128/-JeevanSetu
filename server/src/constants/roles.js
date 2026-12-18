/**
 * User roles supported across the JeevanSetu platform.
 */
const ROLES = Object.freeze({
  PATIENT: 'PATIENT',
  DONOR: 'DONOR',
  ORGANISATION: 'ORGANISATION',
  ADMIN: 'ADMIN',
});

const ROLE_VALUES = Object.freeze(Object.values(ROLES));

module.exports = {
  ROLES,
  ROLE_VALUES,
};
