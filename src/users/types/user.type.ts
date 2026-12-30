// What the API is allowed to send about a user.
// Never the password hash or reset code fields.
export type User = {
  user_pk: string;
  user_name: string;
  user_email: string;
  role: string;
  created_at: Date;
};
