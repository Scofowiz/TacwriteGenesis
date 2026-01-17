/**
 * Library utilities index.
 */

export { api, ApiError, checkHealth, isApiReachable } from './api';
export { 
  graphqlClient, 
  graphqlQuery, 
  graphqlMutation,
  gql,
  USER_FRAGMENT,
  DOCUMENT_FRAGMENT,
  DOCUMENT_VERSION_FRAGMENT,
  AI_SESSION_FRAGMENT,
  AI_MESSAGE_FRAGMENT,
} from './graphql';
