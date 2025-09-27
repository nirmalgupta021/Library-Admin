

import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { APP_CONSTANTS } from './constants';

export class CustomValidators {
  
  static nameValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;
      
      const namePattern = /^[a-zA-Z\s]+$/;
      const isValid = namePattern.test(value) && value.length >= APP_CONSTANTS.NAME_MIN_LENGTH;
      
      return isValid ? null : { invalidName: true };
    };
  }

  static passwordValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (!value) return null;

    const errors: any = {};

    // Check for uppercase letter
    if (!/[A-Z]/.test(value)) {
      errors.missingUppercase = true;
    }

    // Check for lowercase letter  
    if (!/[a-z]/.test(value)) {
      errors.missingLowercase = true;
    }

    // Check for number
    if (!/\d/.test(value)) {
      errors.missingNumber = true;
    }

    // Check for special character
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) {
      errors.missingSpecial = true;
    }

    // Check minimum length (assuming 5 from your requirement)
    if (value.length < 5) {
      errors.minLength = true;
    }

    // Return errors object if any errors exist, otherwise null
    return Object.keys(errors).length > 0 ? errors : null;
  };
}

  static confirmPasswordValidator(passwordField: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const password = control.parent?.get(passwordField)?.value;
      const confirmPassword = control.value;
      
      if (!password || !confirmPassword) return null;
      
      return password === confirmPassword ? null : { passwordMismatch: true };
    };
  }

  static mobileValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;

      const mobilePattern = /^\d+$/;
      const isValid = mobilePattern.test(value) && 
                     value.length >= APP_CONSTANTS.MOBILE_MIN_DIGITS && 
                     value.length <= APP_CONSTANTS.MOBILE_MAX_DIGITS;
      
      return isValid ? null : { invalidMobile: true };
    };
  }

  static ageValidator(minAge: number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;

      const birthDate = new Date(value);
      const today = new Date();
      let calculatedAge = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        calculatedAge = calculatedAge - 1;
      }

      return calculatedAge >= minAge ? null : { ageNotValid: true };
    };
  }

  static addressValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;
      
      return value.length >= APP_CONSTANTS.ADDRESS_MIN_LENGTH ? null : { invalidAddress: true };
    };
  }

  static complaintTitleValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;
      
      const isValid = value.length >= APP_CONSTANTS.COMPLAINT_TITLE_MIN && 
                     value.length <= APP_CONSTANTS.COMPLAINT_TITLE_MAX;
      
      return isValid ? null : { invalidComplaintTitle: true };
    };
  }

  static complaintDescriptionValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;
      
      const isValid = value.length >= APP_CONSTANTS.COMPLAINT_DESC_MIN && 
                     value.length <= APP_CONSTANTS.COMPLAINT_DESC_MAX;
      
      return isValid ? null : { invalidComplaintDescription: true };
    };
  }

  static noLeadingSpecialOrNumber(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const raw = control.value as string;
      if (raw == null || raw === '') return null;
      const value = raw.trimStart();
      if (value.length === 0) return null; // let required/minLength handle empties
      const first = value.charAt(0);
      const ok = /[a-zA-Z]/.test(first); // Only letters allowed as first character
      return ok ? null : { leadingSpecialOrNumber: true };
    };
  }

  static hasAlphanumeric(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value as string;
      if (value == null || value === '') return null;
      const ok = /[a-zA-Z0-9]/.test(value);
      return ok ? null : { allSpecial: true };
    };
  }

  static strictEmailValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string;
    if (!value) return null;
    const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[A-Za-z]{2,}$/;
    return regex.test(value) ? null : { invalidEmail: true };
  };
}
}