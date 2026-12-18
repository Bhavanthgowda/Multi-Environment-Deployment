pipeline {
    agent any

    triggers {
        pollSCM('H/2 * * * *')
        githubPush()
    }

    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()
        timestamps()
    }

    environment {
        IMAGE = "student-management:${BUILD_NUMBER}"
    }

    stages {

        // 1. Download latest GitHub source
        stage('Checkout') {
            steps {
                echo 'Downloading latest project from GitHub...'
                checkout scm
            }
        }

        // 2. Install dependencies and validate code
        stage('Install and Validate') {
            steps {
                echo 'Installing dependencies...'
                bat 'npm install'

                echo 'Checking Node.js syntax...'
                bat 'node --check app.js'
                bat 'node --check public/script.js'

                echo 'Checking Newman installation...'
                bat 'npx newman --version'
            }
        }

        // 3. Create Docker image
        stage('Build Docker Image') {
            steps {
                echo 'Building updated Student Management System...'
                bat 'docker build -t %IMAGE% .'
            }
        }

        // 4. Deploy development environment
        stage('Deploy DEV') {
            steps {
                echo 'Deploying DEVELOPMENT environment...'

                bat '''
                docker volume create student-dev-data
                docker rm -f student-dev 2>NUL

                docker run -d ^
                --name student-dev ^
                --restart unless-stopped ^
                -p 3001:3000 ^
                -e NODE_ENV=development ^
                -e DATA_PROFILE=development ^
                -e "APP_NAME=Student Management DEV" ^
                -e DATA_DIR=/app/data ^
                -v student-dev-data:/app/data ^
                %IMAGE%
                '''

                echo 'Waiting for DEV application...'

                bat '''
                for /L %%i in (1,1,20) do (
                    curl.exe -fsS http://localhost:3001/health >NUL 2>&1
                    if not errorlevel 1 exit /b 0
                    timeout /t 2 /nobreak >NUL
                )

                echo DEV application failed to start.
                exit /b 1
                '''
            }
        }

        // 5. Test development using Postman/Newman
        stage('Test DEV') {
            steps {
                echo 'Testing DEV dashboard and APIs...'

                bat '''
                npx newman run tests/student-api.json ^
                --env-var "baseUrl=http://localhost:3001" ^
                --env-var "expectedEnvironment=development"
                '''
            }
        }

        // 6. Deploy testing environment
        stage('Deploy TEST') {
            steps {
                echo 'Deploying TEST environment...'

                bat '''
                docker volume create student-test-data
                docker rm -f student-test 2>NUL

                docker run -d ^
                --name student-test ^
                --restart unless-stopped ^
                -p 3002:3000 ^
                -e NODE_ENV=test ^
                -e DATA_PROFILE=test ^
                -e "APP_NAME=Student Management TEST" ^
                -e DATA_DIR=/app/data ^
                -v student-test-data:/app/data ^
                %IMAGE%
                '''

                echo 'Waiting for TEST application...'

                bat '''
                for /L %%i in (1,1,20) do (
                    curl.exe -fsS http://localhost:3002/health >NUL 2>&1
                    if not errorlevel 1 exit /b 0
                    timeout /t 2 /nobreak >NUL
                )

                echo TEST application failed to start.
                exit /b 1
                '''
            }
        }

        // 7. Test testing environment
        stage('Test TEST') {
            steps {
                echo 'Running Postman tests against TEST...'

                bat '''
                npx newman run tests/student-api.json ^
                --env-var "baseUrl=http://localhost:3002" ^
                --env-var "expectedEnvironment=test"
                '''
            }
        }

        // 8. Require approval before production
        stage('Production Approval') {
            steps {
                input message: 'DEV and TEST passed. Approve production deployment?',
                      ok: 'Approve Production'
            }
        }

        // 9. Deploy production environment
        stage('Deploy PROD') {
            steps {
                echo 'Deploying PRODUCTION environment...'

                bat '''
                docker volume create student-prod-data
                docker rm -f student-prod 2>NUL

                docker run -d ^
                --name student-prod ^
                --restart unless-stopped ^
                -p 3003:3000 ^
                -e NODE_ENV=production ^
                -e DATA_PROFILE=production ^
                -e "APP_NAME=Student Management PROD" ^
                -e DATA_DIR=/app/data ^
                -v student-prod-data:/app/data ^
                %IMAGE%
                '''

                echo 'Waiting for PROD application...'

                bat '''
                for /L %%i in (1,1,20) do (
                    curl.exe -fsS http://localhost:3003/health >NUL 2>&1
                    if not errorlevel 1 exit /b 0
                    timeout /t 2 /nobreak >NUL
                )

                echo PROD application failed to start.
                exit /b 1
                '''
            }
        }

        // 10. Test production
        stage('Test PROD') {
            steps {
                echo 'Verifying production application...'

                bat '''
                npx newman run tests/student-api.json ^
                --env-var "baseUrl=http://localhost:3003" ^
                --env-var "expectedEnvironment=production"
                '''
            }
        }
    }

    post {
        success {
            echo 'SUCCESS: All environments deployed and tested successfully!'
        }

        failure {
            echo 'FAILURE: Pipeline failed. Check the failed stage and Console Output.'
        }

        always {
            echo 'Student Management Deployment Pipeline completed.'
        }
    }
}
