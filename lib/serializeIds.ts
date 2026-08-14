import { ObjectId } from "mongodb";

export function serializeIds(obj: any): any {
  if (obj === null || obj === undefined) return obj;

  if (obj instanceof ObjectId) {
    return obj.toString();
  }

  if (Array.isArray(obj)) {
    return obj.map(item => serializeIds(item));
  }

  if (typeof obj === 'object') {
    const result: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value instanceof ObjectId) {
        result[key] = value.toString();
      } else if (typeof value === 'object' && value !== null) {
        result[key] = serializeIds(value);
      } else {
        result[key] = value;
      }
    }
    return result;
  }

  return obj;
}
