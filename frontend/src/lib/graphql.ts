/**
 * GraphQL client configuration using graphql-request.
 */

import { GraphQLClient, gql } from 'graphql-request';
import { getAccessToken } from '../stores/auth';

// API URL from environment
const GRAPHQL_URL = import.meta.env.VITE_GRAPHQL_URL || 'http://localhost:8000/graphql';

/**
 * Create a configured GraphQL client.
 */
export function createGraphQLClient(): GraphQLClient {
  return new GraphQLClient(GRAPHQL_URL, {
    headers: () => {
      const token = getAccessToken();
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
  });
}

// Singleton client instance
export const graphqlClient = createGraphQLClient();

/**
 * Execute a GraphQL query with the configured client.
 */
export async function graphqlQuery<T, V extends Record<string, unknown> = Record<string, unknown>>(
  query: string,
  variables?: V
): Promise<T> {
  return graphqlClient.request<T>(query, variables);
}

/**
 * Execute a GraphQL mutation with the configured client.
 */
export async function graphqlMutation<T, V extends Record<string, unknown> = Record<string, unknown>>(
  mutation: string,
  variables?: V
): Promise<T> {
  return graphqlClient.request<T>(mutation, variables);
}

// Re-export gql for query definitions
export { gql };

// Common GraphQL fragments
export const USER_FRAGMENT = gql`
  fragment UserFields on User {
    id
    email
    displayName
    avatarUrl
    status
    role
    createdAt
    updatedAt
  }
`;

export const DOCUMENT_FRAGMENT = gql`
  fragment DocumentFields on Document {
    id
    userId
    title
    status
    visibility
    type
    projectId
    tags
    wordCount
    characterCount
    createdAt
    updatedAt
    lastSyncedAt
  }
`;

export const DOCUMENT_VERSION_FRAGMENT = gql`
  fragment DocumentVersionFields on DocumentVersion {
    id
    documentId
    versionNumber
    wordCount
    characterCount
    changeDescription
    isAutoSave
    createdAt
    createdBy
  }
`;

export const AI_SESSION_FRAGMENT = gql`
  fragment AISessionFields on AISession {
    id
    userId
    documentId
    providerId
    providerType
    modelId
    title
    messageCount
    totalTokensIn
    totalTokensOut
    createdAt
    updatedAt
  }
`;

export const AI_MESSAGE_FRAGMENT = gql`
  fragment AIMessageFields on AIMessage {
    id
    sessionId
    role
    content
    tokensIn
    tokensOut
    modelId
    interactionType
    suggestionStatus
    qualityScore
    latencyMs
    createdAt
  }
`;
