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
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install and Validate') {
            steps {
                bat 'npm install'
                bat 'node --check app.js'
                bat 'node --check public/script.js'
                bat 'npx newman --version'
            }
        }

        stage('Build Docker Image') {
            steps {
                bat 'docker build -t %IMAGE% .'
            }
        }

        stage('Deploy DEV') {
            steps {
                bat '''
                docker volume create student-dev-data
                docker rm -f student-dev 2>NUL
                docker run -d --name student-dev --restart unless-stopped -p 3001:3000 -e NODE_ENV=development -e DATA_PROFILE=development -e "APP_NAME=Student Management DEV" -e DATA_DIR=/app/data -v student-dev-data:/app/data %IMAGE%
                '''
                bat '''
                for /L %%i in (1,1,30) do (
                    curl.exe -fsS http://localhost:3001/health >NUL 2>&1
                    if not errorlevel 1 exit /b 0
                    timeout /t 2 /nobreak >NUL
                )
                echo DEV failed to start.
                exit /b 1
                '''
            }
        }

        stage('Test DEV') {
            steps {
                bat 'npx newman run tests/student-api.json --env-var "baseUrl=http://localhost:3001" --env-var "expectedEnvironment=development"'
            }
        }

        stage('Deploy TEST') {
            steps {
                bat '''
                docker volume create student-test-data
                docker rm -f student-test 2>NUL
                docker run -d --name student-test --restart unless-stopped -p 3002:3000 -e NODE_ENV=test -e DATA_PROFILE=test -e "APP_NAME=Student Management TEST" -e DATA_DIR=/app/data -v student-test-data:/app/data %IMAGE%
                '''
                bat '''
                for /L %%i in (1,1,30) do (
                    curl.exe -fsS http://localhost:3002/health >NUL 2>&1
                    if not errorlevel 1 exit /b 0
                    timeout /t 2 /nobreak >NUL
                )
                echo TEST failed to start.
                exit /b 1
                '''
            }
        }

        stage('Test TEST') {
            steps {
                bat 'npx newman run tests/student-api.json --env-var "baseUrl=http://localhost:3002" --env-var "expectedEnvironment=test"'
            }
        }

        stage('Production Approval') {
            steps {
                input message: 'DEV and TEST passed. Approve production deployment?', ok: 'Approve Production'
            }
        }

        stage('Deploy PROD') {
            steps {
                bat '''
                docker volume create student-prod-data
                docker rm -f student-prod 2>NUL
                docker run -d --name student-prod --restart unless-stopped -p 3003:3000 -e NODE_ENV=production -e DATA_PROFILE=production -e "APP_NAME=Student Management PROD" -e DATA_DIR=/app/data -v student-prod-data:/app/data %IMAGE%
                '''
                bat '''
                for /L %%i in (1,1,30) do (
                    curl.exe -fsS http://localhost:3003/health >NUL 2>&1
                    if not errorlevel 1 exit /b 0
                    timeout /t 2 /nobreak >NUL
                )
                echo PROD failed to start.
                exit /b 1
                '''
            }
        }

        stage('Test PROD') {
            steps {
                bat 'npx newman run tests/student-api.json --env-var "baseUrl=http://localhost:3003" --env-var "expectedEnvironment=production"'
            }
        }
    }

    post {
        success {
            echo 'SUCCESS: DEV, TEST and PROD deployment and API tests passed.'
        }
        failure {
            echo 'FAILURE: Check the failed stage and Console Output.'
        }
        always {
            echo 'Student Management CI/CD pipeline completed.'
        }
    }
}
