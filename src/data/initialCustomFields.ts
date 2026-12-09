import { CustomFieldDefinition } from '../types';

export const INITIAL_CUSTOM_FIELDS: CustomFieldDefinition[] = [
  {
    "id": "cf-book-1",
    "key": "isbn",
    "label": "شابک (ISBN)",
    "type": "text",
    "targetEntity": "BOOK",
    "isRequired": false,
    "defaultValue": "",
    "isSystem": true
  },
  {
    "id": "cf-book-2",
    "key": "publishYear",
    "label": "سال چاپ",
    "type": "number",
    "targetEntity": "BOOK",
    "isRequired": false,
    "defaultValue": "۱۴۰۲",
    "isSystem": false
  },
  {
    "id": "cf-pam-1",
    "key": "courseCode",
    "label": "کد دوره آموزشی",
    "type": "text",
    "targetEntity": "PAMPHLET",
    "isRequired": false,
    "defaultValue": "",
    "isSystem": false
  },
  {
    "id": "cf-per-1",
    "key": "nationalCode",
    "label": "کد ملی",
    "type": "text",
    "targetEntity": "PERSONNEL",
    "isRequired": false,
    "defaultValue": "",
    "isSystem": false
  }
];
