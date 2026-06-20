// WARNING: do not commit this file to git — add src/config/auth.js to .gitignore
export const authConfig = {
  Auth: {
    Cognito: {
      userPoolId: 'us-west-2_i1aVrEZbd',
      userPoolClientId: '4cqvoglaefv22s530514l0lifh',
      loginWith: {
        oauth: {
          domain: 'resumeradar-auth.auth.us-west-2.amazoncognito.com',
          scopes: ['openid', 'email', 'profile'],
          redirectSignIn: ['http://localhost:3000', 'https://drop5wfazvg0i.cloudfront.net'],
          redirectSignOut: ['http://localhost:3000', 'https://drop5wfazvg0i.cloudfront.net'],
          responseType: 'code',
        },
      },
    },
  },
};
