import WalletView from '../../shared/wallet/WalletView'
import { portalApi } from '../../user/services/portalApi'

const api = { getWallet: portalApi.getWallet, withdraw: portalApi.withdraw }

/** /reporter/wallet: money earned from views of the reporter's news, and withdrawals. */
function WalletPage({ onLogout }) {
  return <WalletView api={api} kycPath="/reporter/profile" onAuthError={onLogout} />
}

export default WalletPage
