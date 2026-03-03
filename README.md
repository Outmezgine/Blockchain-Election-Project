# Election Project

Voting DApp built on Ethereum featuring secure user voting with a Merkle Tree structure and automated user validation with real ERC20 rewards for every ballot cast. Includes smart contract algorithmic candidate matching built to fit optimal political matching for the individual voter preferences.

## Main Features

1. Merkle Tree Security. Only pre approved addresses from the whitelist can vote. Verification is performed on chain using OpenZeppelin Merkle Tree to ensure gas efficiency.
2. No Double Voting. The smart contract includes logic to ensure each address can only cast a single vote.
3. Voter Rewards. Every participant automatically receives 1 ERC20 token to their wallet upon successful voting.
4. Time Locked Elections. Voting is restricted to a specific timeframe set by the admin. Results are calculated and finalized automatically once the timer expires.
5. Algorithmic Voting. A smart matching feature where voters input preferences from 1 to 10 on three main topics. The contract calculates the Absolute Difference to find the best matching candidate.

## Technologies Used

1. Solidity
2. React and Vite
3. Ethers js
4. OpenZeppelin Contracts
5. Hardhat
6. MetaMask

## How to Run the Project Locally

Follow these steps to run the project on your machine.

### Step 1. Install Dependencies
Open a terminal in the main project folder and run:
```shell
npm install
```
Then open the client folder and do the same:
```shell
cd client
npm install
```

### Step 2. Start the Local Blockchain
Open a terminal in the main folder and run the Hardhat node. Keep this terminal open:
```shell
npx hardhat node
```

### Step 3. Compile and Deploy
Open a new terminal in the main folder and run:
```shell
npx hardhat compile
npx hardhat run scripts/deploy.js --network localhost
```
Copy the deployed contract address from the terminal output.

### Step 4. Update Frontend Configuration
Open client/src/App.jsx and paste the new contract address into the contractAddress variable.
Ensure the Election.json file is updated in the client/src/utils folder.

### Step 5. Start the Frontend
In the client terminal run:
```shell
npm run dev
```

## Known Issues and Notes

1. Manual Refresh. Upon timer expiration a manual page refresh is required to update the UI and display the final winner.
2. MetaMask Sync. When restarting the Hardhat node remember to clear your MetaMask activity tab to prevent errors.