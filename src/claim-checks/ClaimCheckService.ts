import { HttpClient } from '../HttpClient';
import {
  CloseClaimChecksParams,
  CloseClaimChecksResponse,
  GetClaimableChecksParams,
  GetClaimableChecksResponse,
  GetClaimChecksParams,
  GetClaimChecksResponse,
  GetClaimCheckTotalsParams,
  GetClaimCheckTotalsResponse,
  GetClaimHistoryParams,
  GetClaimHistoryResponse,
} from './types';

export type ClaimCheckServiceSettings = {
  httpClient: HttpClient;
  debug?: boolean;
};

const basePath = '/claim-checks';

/**
 * Service for managing claim checks
 */
export class ClaimCheckService {
  private readonly httpClient: HttpClient;
  private readonly _debug: boolean | undefined;

  constructor(settings: ClaimCheckServiceSettings) {
    this.httpClient = settings.httpClient;
    this._debug = settings.debug;
  }

  /**
   * Retrieves claim checks for a user with optional status filtering
   *
   * @param {GetClaimChecksParams} params - User identifier and optional status filter
   * @returns {Promise<GetClaimChecksResponse>} List of claim checks
   */
  public async getClaimChecks(params: GetClaimChecksParams): Promise<GetClaimChecksResponse> {
    const queryParams: Record<string, string> = {
      user_identifier: params.user_identifier,
      user_identifier_type: params.user_identifier_type,
    };

    if (params.status) {
      queryParams.status = params.status;
    }

    const response = await this.httpClient.get<GetClaimChecksResponse>({
      path: basePath,
      queryParams,
    });
    return response.data;
  }

  /**
   * Closes open claim checks, aggregating and signing them for on-chain claiming
   *
   * @param {CloseClaimChecksParams} params - User identifier and claim check IDs to close
   * @returns {Promise<CloseClaimChecksResponse>} Array of signed claim responses ready for on-chain execution
   */
  public async closeClaimChecks(params: CloseClaimChecksParams): Promise<CloseClaimChecksResponse> {
    const response = await this.httpClient.post<CloseClaimChecksResponse>({
      path: `${basePath}/close`,
      postData: {
        userIdentifier: params.user_identifier,
        userIdentifierType: params.user_identifier_type,
        claim_check_ids: params.claim_check_ids,
        signature: params.signature,
        signature_message: params.signature_message,
        chain_id: params.chain_id,
      },
    });
    return response.data;
  }

  /**
   * Retrieves all claimable claim checks for a user
   * Returns only unclaimed checks with valid (non-expired) deadlines
   *
   * @param {GetClaimableChecksParams} params - User identifier parameters
   * @returns {Promise<GetClaimableChecksResponse>} Array of claimable claim checks
   */
  public async getClaimableChecks(params: GetClaimableChecksParams): Promise<GetClaimableChecksResponse> {
    const response = await this.httpClient.post<GetClaimableChecksResponse>({
      path: `${basePath}/claim`,
      postData: {
        userIdentifier: params.user_identifier,
        userIdentifierType: params.user_identifier_type,
      },
    });
    return response.data;
  }

  /**
   * Gets aggregated totals of claim checks for a user, one row per currency per
   * state. The `unclaimed` array is the umbrella: it contains rows labeled
   * `status: 'open'` (still accumulating, not claimable yet) and
   * `status: 'closed'` (ready to claim on-chain). Expired checks are excluded
   * from open/closed rows. Claimed checks are past claims (`status: 'claimed'`).
   *
   * The optional `reason` filter narrows which rows are summed by earning type
   * without changing the response shape. When omitted, all earning types are
   * merged into one figure per currency and state.
   *
   * @param {GetClaimCheckTotalsParams} params - User identifier and optional status and reason filters
   * @returns {Promise<GetClaimCheckTotalsResponse>} Totals grouped by status and currency
   */
  public async getClaimCheckTotals(params: GetClaimCheckTotalsParams): Promise<GetClaimCheckTotalsResponse> {
    const queryParams: Record<string, string> = {
      user_identifier: params.user_identifier,
      user_identifier_type: params.user_identifier_type,
    };

    if (params.status) {
      queryParams.status = params.status;
    }

    if (params.reason) {
      queryParams.reason = params.reason;
    }

    const response = await this.httpClient.get<GetClaimCheckTotalsResponse>({
      path: `${basePath}/totals`,
      queryParams,
    });
    return response.data;
  }

  /**
   * Returns a paginated list of a user's completed on-chain claim rows for the
   * project. Each row corresponds to one (transaction hash, currency) pair —
   * a single transaction that settled multiple currencies produces multiple
   * consecutive rows sharing the same `hash`. Only claim checks with
   * status = 'claimed' are returned, ordered by claimed_at DESC.
   *
   * `total_count` counts (hash, currency) rows, not distinct transactions.
   * `amount` is a raw integer string — divide by 10 ** currency_decimals
   * before displaying to users.
   *
   * @param {GetClaimHistoryParams} params - User identifier and pagination
   * @returns {Promise<GetClaimHistoryResponse>} Paginated (hash, currency) claim history
   */
  public async getClaimHistory(params: GetClaimHistoryParams): Promise<GetClaimHistoryResponse> {
    const queryParams: Record<string, string | number> = {
      user_identifier: params.user_identifier,
      user_identifier_type: params.user_identifier_type,
    };

    if (params.page !== undefined) {
      queryParams.page = params.page;
    }
    if (params.page_size !== undefined) {
      queryParams.page_size = params.page_size;
    }

    const response = await this.httpClient.get<GetClaimHistoryResponse>({
      path: `${basePath}/claim-history`,
      queryParams,
    });
    return response.data;
  }
}
