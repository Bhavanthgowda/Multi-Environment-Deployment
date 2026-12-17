
pipeline {
    agent any

    // Automatic GitHub triggers
    triggers {
        pollSCM('H/2 * * * *')
        githubPush()
    }

    environment {
        IMAGE = "student-management:${BUILD_NUMBER}"
    }

    stages {

        // 1. Checkout source code
        stage('Checkout') {
            steps {
                echo 'Downloading project from GitHub...'
                checkout scm
            }
        }

        // 2. Install dependencies
        stage('Install Dependencies') {
            steps {
                echo 'Installing Node.js dependencies...'
                bat 'npm install'
            }
        }

        // 3. Build Docker image
        stage('Build Docker Image') {
            steps {
                echo 'Building Docker image...'
                bat 'docker build -t %IMAGE% .'
            }
        }

        // 4. Deploy Development
        stage('Deploy DEV') {
            steps {
                echo 'Deploying to Development...'

                bat '''
                docker rm -f student-dev 2>NUL
                docker run -d --name student-dev -p 3001:3000 -e NODE_ENV=development -e "APP_NAME=Student Management DEV" %IMAGE%
                '''
            }
        }

        // 5. Test Development using Postman/Newman
        stage('Test DEV') {
            steps {
                echo 'Running Postman API tests on DEV...'

                bat 'npx newman run tests/student-api.json --env-var "baseUrl=http://localhost:3001"'
            }
        }

        // 6. Deploy Testing
        stage('Deploy TEST') {
            steps {
                echo 'Deploying to Testing...'

                bat '''
                docker rm -f student-test 2>NUL
                docker run -d --name student-test -p 3002:3000 -e NODE_ENV=test -e "APP_NAME=Student Management TEST" %IMAGE%
                '''
            }
        }

        // 7. Test Testing using Postman/Newman
        stage('Test TEST') {
            steps {
                echo 'Running Postman API tests on TEST...'

                bat 'npx newman run tests/student-api.json --env-var "baseUrl=http://localhost:3002"'
            }
        }

        // 8. Production approval
        stage('Production Approval') {
            steps {
                input message: 'DEV and TEST passed. Approve production deployment?',
                      ok: 'Approve Production'
            }
        }

        // 9. Deploy Production
        stage('Deploy PROD') {
            steps {
                echo 'Deploying to Production...'

                bat '''
                docker rm -f student-prod 2>NUL
                docker run -d --name student-prod -p 3003:3000 -e NODE_ENV=production -e "APP_NAME=Student Management PROD" %IMAGE%
                '''
            }
        }

        // 10. Test Production using Postman/Newman
        stage('Test PROD') {
            steps {
                echo 'Running Postman API tests on PROD...'

                bat 'npx newman run tests/student-api.json --env-var "baseUrl=http://localhost:3003"'
            }
        }
    }

    post {
        success {
            echo 'SUCCESS: All environments deployed and API tests passed!'
        }

        failure {
            echo 'FAILURE: Pipeline failed. Check Jenkins Console Output.'
        }

        always {
            echo 'Multi-Environment Deployment Pipeline execution completed.'
        }
    }
}
