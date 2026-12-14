export function getPasswordChangeValidationError(currentPassword, newPassword, confirmation) {
  if (!currentPassword) return 'Please enter your current password.';
  if (!newPassword) return 'Please enter a new password.';
  if (newPassword.length < 8) return 'New password must be at least 8 characters long.';
  if (newPassword.length > 128) return 'New password cannot exceed 128 characters.';
  if (newPassword !== confirmation) return 'New passwords do not match.';
  if (newPassword === currentPassword) {
    return 'New password must be different from the current password.';
  }
  return null;
}
