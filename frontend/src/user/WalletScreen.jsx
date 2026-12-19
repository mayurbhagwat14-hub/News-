import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import PortalPage from './components/PortalPage'
import WalletView from '../shared/wallet/WalletView'
import { userAuthApi, userSession } from './services/userAuth'

const api = { getWallet: userAuthApi.getWallet, withdraw: userAuthApi.withdraw }

/** /user/wallet: money earned from views of the user's news, and withdrawals. */
function WalletScreen() {
  const navigate = useNavigate()
  const onAuthError = useCallback(() => {
    userSession.clear()
    navigate('/user/login', { replace: true, state: { from: '/user/wallet' } })
  }, [navigate])

  return (
    <PortalPage title="My Wallet">
      <WalletView api={api} kycPath="/user/send-news" onAuthError={onAuthError} />
    </PortalPage>
  )
}

export default WalletScreen
