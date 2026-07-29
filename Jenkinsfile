// develop 브랜치에 push 되면 EC2 호스트에 SSH로 접속해
// git pull + docker compose 재배포를 실행하는 파이프라인.
//
// 사전 준비 (Jenkins 관리 화면에서):
//   1. Credentials 에 'ec2-deploy-key' 라는 ID로 SSH Username with private key 등록
//      (Username: ubuntu, Private key: 아래 안내대로 발급한 배포 전용 키)
//   2. 이 Jenkinsfile 을 사용하는 Pipeline job 을 만들고 GitLab repo(develop)를 SCM 으로 연결

pipeline {
    agent any

    options {
        gitLabConnection('gitlab')
    }

    triggers {
        // GitLab webhook 이 안 붙는 환경이면 이 트리거는 무시되고
        // Jenkins job 설정에서 Poll SCM (예: H/5 * * * *) 로 대체 가능
        gitlab(triggerOnPush: true, triggerOnMergeRequest: false,
               branchFilterType: 'NameBasedFilter', includeBranchesSpec: 'develop')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Deploy to EC2') {
            steps {
                sshagent(credentials: ['ec2-deploy-key']) {
                    sh '''
                        ssh -o StrictHostKeyChecking=no ubuntu@localhost '
                            cd ~/S15P11E204-deploy &&
                            git fetch origin develop &&
                            git reset --hard origin/develop &&
                            docker compose up -d --build
                        '
                    '''
                }
            }
        }
    }

    post {
        success {
            echo '배포 성공'
        }
        failure {
            echo '배포 실패 - 콘솔 로그 확인'
        }
    }
}
